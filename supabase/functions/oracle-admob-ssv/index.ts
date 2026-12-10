/**
 * oracle-admob-ssv — Server-Side Verification des pubs récompensées AdMob.
 *
 * Google AdMob appelle cette URL (GET) quand un utilisateur de l'appli
 * « L'Oracle de Séléné » a regardé une pub récompensée jusqu'au bout.
 * On vérifie la signature ECDSA de Google, puis on marque le jeton
 * (custom_data) comme récompensé : l'appli peut alors débloquer la lecture
 * via oracle-reading { action: 'unlock-ad' }.
 *
 * URL à déclarer dans AdMob (bloc d'annonces récompensé → Vérification côté serveur) :
 *   https://jmklarbngqkwakogmsec.supabase.co/functions/v1/oracle-admob-ssv
 *
 * Deploy : supabase functions deploy oracle-admob-ssv --no-verify-jwt
 * (Google n'envoie pas de JWT Supabase ; la sécurité = signature Google.)
 */
// @ts-nocheck — environnement Deno Edge Function
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0'
import { fetchAdmobKeys, verifySsv } from '../_shared/oracle/admobSsv.js'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

let keyCache: { at: number; keys: Map<string, CryptoKey> } | null = null

async function getKey(keyId: string) {
  if (!keyCache || Date.now() - keyCache.at > 6 * 3600 * 1000) {
    keyCache = { at: Date.now(), keys: await fetchAdmobKeys() }
  }
  if (!keyCache.keys.has(keyId)) {
    keyCache = { at: Date.now(), keys: await fetchAdmobKeys() } // rotation des clés Google
  }
  return keyCache.keys.get(keyId)
}

serve(async (req: Request) => {
  if (req.method !== 'GET') return new Response('method_not_allowed', { status: 405 })
  const url = new URL(req.url)
  const rawQuery = url.search.startsWith('?') ? url.search.slice(1) : url.search
  const params = url.searchParams

  let valid = false
  try {
    valid = await verifySsv(rawQuery, getKey)
  } catch (err) {
    console.error('[ssv] vérification impossible :', err)
  }
  if (!valid) return new Response('invalid_signature', { status: 400 })

  const nonce = (params.get('custom_data') || '').toLowerCase()
  if (!/^[a-f0-9]{32,64}$/.test(nonce)) {
    // Appel de test depuis la console AdMob (bouton « Vérifier l'URL ») : signature OK, rien à débloquer.
    return new Response('ok', { status: 200 })
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { error } = await supabase
    .from('oracle_ad_tokens')
    .update({
      rewarded_at: new Date().toISOString(),
      ad_unit: params.get('ad_unit') || null,
      transaction_id: params.get('transaction_id') || null,
    })
    .eq('nonce', nonce)
    .is('rewarded_at', null)
  if (error && error.code !== '23505') console.error('[ssv] mise à jour du jeton :', error.message)

  // Toujours 200 une fois la signature valide, pour que Google ne réessaie pas en boucle.
  return new Response('ok', { status: 200 })
})
