/**
 * Vérification de signature des callbacks SSV AdMob (pubs récompensées).
 * Doc : https://developers.google.com/admob/android/ssv
 *
 * Message signé = la query string jusqu'à « &signature= » (exclu).
 * Signature = ECDSA P-256 / SHA-256, encodée DER puis en base64 « web-safe ».
 * Clés publiques : https://www.gstatic.com/admob/reward/verifier-keys.json
 */

export const ADMOB_KEYS_URL = 'https://www.gstatic.com/admob/reward/verifier-keys.json'

export function b64ToBytes(b64) {
  const norm = String(b64).replace(/-/g, '+').replace(/_/g, '/')
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4)
  const bin = atob(padded)
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

/** Signature ECDSA DER (SEQUENCE{INTEGER r, INTEGER s}) → format brut r||s (64 octets) attendu par WebCrypto. */
export function derToRaw(der) {
  let i = 0
  if (der[i++] !== 0x30) return null
  if (der[i] & 0x80) i += 1 + (der[i] & 0x7f)
  else i += 1
  const readInt = () => {
    if (der[i++] !== 0x02) return null
    const len = der[i++]
    let v = der.slice(i, i + len)
    i += len
    while (v.length > 32 && v[0] === 0) v = v.slice(1)
    if (v.length > 32) return null
    const out = new Uint8Array(32)
    out.set(v, 32 - v.length)
    return out
  }
  const r = readInt()
  const s = readInt()
  if (!r || !s) return null
  const raw = new Uint8Array(64)
  raw.set(r, 0)
  raw.set(s, 32)
  return raw
}

/** Charge les clés publiques Google : Map(keyId → CryptoKey). */
export async function fetchAdmobKeys(fetchImpl = fetch) {
  const resp = await fetchImpl(ADMOB_KEYS_URL)
  const data = await resp.json()
  const keys = new Map()
  for (const k of data.keys || []) {
    const key = await crypto.subtle.importKey('spki', b64ToBytes(k.base64), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    keys.set(String(k.keyId), key)
  }
  return keys
}

/**
 * @param {string} rawQuery  query string brute, sans le « ? »
 * @param {(keyId: string) => Promise<CryptoKey|undefined>} getKey
 */
export async function verifySsv(rawQuery, getKey) {
  const sigIndex = rawQuery.indexOf('&signature=')
  if (sigIndex < 0) return false
  const params = new URLSearchParams(rawQuery)
  const signature = params.get('signature')
  const keyId = params.get('key_id')
  if (!signature || !keyId) return false
  const raw = derToRaw(b64ToBytes(signature))
  if (!raw) return false
  const key = await getKey(keyId)
  if (!key) return false
  const message = new TextEncoder().encode(rawQuery.slice(0, sigIndex))
  return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, raw, message)
}
