/**
 * oracle-reading — Supabase Edge Function
 *
 * Débloque la lecture complète de Marc (Oracle Terre & Ciel)
 * (page cachée /terre-et-ciel/oracle) : 0,99 € via Stripe, ou code promo.
 *
 * La lecture est GÉNÉRÉE ICI, côté serveur, par le moteur maison
 * (Gemini via _shared/oracle/geminiReading.js, secours : _shared/oracle/marcEngine.js) :
 * impossible de l'obtenir sans payer.
 *
 * Promesse au visiteur : « 100 % anonyme, rien n'est sauvegardé ».
 *   → la question, le tirage et le texte ne sont JAMAIS écrits en base.
 *   → seul un journal anonyme `oracle_unlocks` (date, montant, code) est tenu.
 *   → le tirage voyage dans les metadata du PaymentIntent le temps du paiement.
 *
 * ─── Actions (POST JSON avec `action`) ───
 *   quote         { promoCode? }                → prix final + validité du code
 *   create-intent { draw, promoCode? }          → PaymentIntent (prix calculé serveur)
 *   unlock-paid   { paymentIntentId, question } → vérifie le paiement → lecture
 *   unlock-free   { draw, question, promoCode } → code 100 % → lecture
 *   ad-start      {}                            → jeton pour une pub récompensée (appli)
 *   unlock-ad     { nonce, draw, question }     → pub confirmée par AdMob (SSV) → lecture
 *   unlock-play   { purchaseToken, productId, draw, question } → achat Google Play 0,99 € → lecture
 *
 * ─── Secrets requis (déjà présents pour stripe-donation) ───
 *   STRIPE_SECRET_KEY
 *
 * ─── Deploy ───
 *   supabase functions deploy oracle-reading --no-verify-jwt
 *   (visiteurs anonymes : pas de JWT Supabase)
 */
// @ts-nocheck — environnement Deno Edge Function
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0'
import { readMarc } from '../_shared/oracle/marcEngine.js'
import { geminiReading } from '../_shared/oracle/geminiReading.js'
import { PILE_KEYS, sanitizeDraw } from '../_shared/oracle/oracleDraw.js'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY')!
const STRIPE_API = 'https://api.stripe.com/v1'
const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY') || ''

/**
 * Écrit la lecture : Gemini (réponse vraiment adaptée à la question) si possible,
 * sinon la lecture du moteur maison. Ne lève jamais d'erreur : la personne a
 * toujours sa lecture.
 */
// Langue choisie dans l'Oracle (sélecteur du site / de l'appli) → langue de rédaction de Gemini.
const LANGUAGE_NAMES: Record<string, string> = { fr: 'Français', en: 'English', es: 'Español', de: 'Deutsch', pt: 'Português' }

async function writeReading(draw, question: string, language = 'Français') {
  const local = readMarc({ draw, question })
  try {
    const ai = await geminiReading({ draw, question, irma: local, apiKey: GEMINI_API_KEY, language })
    if (ai.ok) return ai.reading
    console.warn('[oracle] Gemini indisponible, lecture locale servie :', ai.errors.join(' | '))
  } catch (err) {
    console.error('[oracle] Gemini erreur inattendue :', err)
  }
  return local
}

const BASE_PRICE_CENTS = 99
const STRIPE_MIN_CENTS = 50 // minimum Stripe en EUR

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

const admin = () =>
  createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

function toFormBody(params: Record<string, unknown>, prefix = ''): string {
  const pairs: string[] = []
  for (const [k, v] of Object.entries(params)) {
    const key = prefix ? `${prefix}[${k}]` : k
    if (v === null || v === undefined) continue
    if (typeof v === 'object' && !Array.isArray(v)) pairs.push(toFormBody(v as Record<string, unknown>, key))
    else pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`)
  }
  return pairs.filter(Boolean).join('&')
}

async function stripeRequest(path: string, body?: Record<string, unknown>) {
  const resp = await fetch(`${STRIPE_API}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body ? toFormBody(body) : undefined,
  })
  const data = await resp.json()
  if (!resp.ok) throw new Error(data.error?.message || `Stripe ${resp.status}`)
  return data
}

// Tirage compact pour les metadata Stripe : "12,5r,33|8,41,2r|…" (ordre PILE_KEYS)
function encodeDraw(draw) {
  return PILE_KEYS.map((k) => draw.piles[k].map((c) => `${c.n}${c.r ? 'r' : ''}`).join(',')).join('|')
}
function decodeDraw(s: string) {
  const groups = String(s || '').split('|')
  if (groups.length !== PILE_KEYS.length) return null
  const piles = {}
  PILE_KEYS.forEach((k, i) => {
    piles[k] = groups[i].split(',').map((t) => ({ n: parseInt(t, 10), r: t.endsWith('r') }))
  })
  return sanitizeDraw({ piles })
}

function cleanQuestion(q: unknown) {
  return typeof q === 'string' ? q.trim().slice(0, 240) : ''
}

function cleanCode(c: unknown) {
  return typeof c === 'string' ? c.trim().toUpperCase().slice(0, 32) : ''
}

/** Lit un code sans le consommer. */
async function lookupPromo(supabase, code: string) {
  if (!code) return { valid: false, reason: 'empty' }
  const { data } = await supabase
    .from('oracle_promo_codes')
    .select('code, discount_percent, max_uses, uses_count, expires_at, is_active')
    .eq('code', code)
    .maybeSingle()
  if (!data) return { valid: false, reason: 'unknown' }
  if (!data.is_active) return { valid: false, reason: 'inactive' }
  if (data.expires_at && new Date(data.expires_at) <= new Date()) return { valid: false, reason: 'expired' }
  if (data.max_uses != null && data.uses_count >= data.max_uses) return { valid: false, reason: 'exhausted' }
  return { valid: true, code: data.code, discountPercent: data.discount_percent }
}

function priceAfter(discountPercent: number) {
  const raw = Math.round((BASE_PRICE_CENTS * (100 - discountPercent)) / 100)
  if (raw <= 0) return 0
  return Math.max(raw, STRIPE_MIN_CENTS)
}

const PROMO_MESSAGES = {
  empty: 'Saisissez un code.',
  unknown: 'Ce code n’existe pas.',
  inactive: 'Ce code n’est plus actif.',
  expired: 'Ce code a expiré.',
  exhausted: 'Ce code a déjà été utilisé le nombre maximum de fois.',
}

async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' })

  let body
  try {
    body = await req.json()
  } catch {
    return json(400, { error: 'invalid_json' })
  }
  const { action } = body
  const supabase = admin()

  // ── 1. QUOTE : prix final pour un code éventuel ──
  if (action === 'quote') {
    const code = cleanCode(body.promoCode)
    if (!code) return json(200, { basePriceCents: BASE_PRICE_CENTS, priceCents: BASE_PRICE_CENTS, promo: null })
    const promo = await lookupPromo(supabase, code)
    if (!promo.valid) {
      return json(200, {
        basePriceCents: BASE_PRICE_CENTS,
        priceCents: BASE_PRICE_CENTS,
        promo: { code, valid: false, message: PROMO_MESSAGES[promo.reason] },
      })
    }
    return json(200, {
      basePriceCents: BASE_PRICE_CENTS,
      priceCents: priceAfter(promo.discountPercent),
      promo: { code: promo.code, valid: true, discountPercent: promo.discountPercent },
    })
  }

  // ── 2. CREATE-INTENT : paiement Stripe (prix calculé ici, jamais par le client) ──
  if (action === 'create-intent') {
    const draw = sanitizeDraw(body.draw)
    if (!draw) return json(400, { error: 'invalid_draw' })

    let amount = BASE_PRICE_CENTS
    let promoCode = ''
    const code = cleanCode(body.promoCode)
    if (code) {
      const promo = await lookupPromo(supabase, code)
      if (!promo.valid) return json(400, { error: 'invalid_promo', message: PROMO_MESSAGES[promo.reason] })
      amount = priceAfter(promo.discountPercent)
      promoCode = promo.code
      if (amount === 0) return json(400, { error: 'use_free_unlock' })
    }

    try {
      const intent = await stripeRequest('/payment_intents', {
        amount,
        currency: 'eur',
        automatic_payment_methods: { enabled: true },
        description: 'Lecture Oracle Terre & Ciel — Marc (divertissement)',
        statement_descriptor_suffix: 'ORACLE',
        metadata: {
          kind: 'oracle',
          draw: encodeDraw(draw),
          promo_code: promoCode,
        },
      })
      return json(200, { clientSecret: intent.client_secret, paymentIntentId: intent.id, amountCents: amount })
    } catch (err) {
      return json(502, { error: 'stripe_create_failed', detail: String(err.message || err) })
    }
  }

  // ── 3. UNLOCK-PAID : vérifie le paiement chez Stripe puis écrit la lecture ──
  if (action === 'unlock-paid') {
    const { paymentIntentId } = body
    if (!paymentIntentId || typeof paymentIntentId !== 'string' || !paymentIntentId.startsWith('pi_')) {
      return json(400, { error: 'missing_payment_intent_id' })
    }
    let intent
    try {
      intent = await stripeRequest(`/payment_intents/${encodeURIComponent(paymentIntentId)}`)
    } catch (err) {
      return json(502, { error: 'stripe_fetch_failed', detail: String(err.message || err) })
    }
    const md = intent.metadata || {}
    if (md.kind !== 'oracle') return json(400, { error: 'wrong_intent_kind' })
    if (intent.status !== 'succeeded') return json(402, { error: 'payment_not_succeeded', status: intent.status })
    if (intent.currency !== 'eur') return json(400, { error: 'wrong_currency' })

    const draw = decodeDraw(md.draw)
    if (!draw) return json(400, { error: 'invalid_draw_metadata' })

    // Journal anonyme (idempotent : un même paiement n'est compté qu'une fois)
    const { error: insErr } = await supabase.from('oracle_unlocks').insert({
      kind: 'paid',
      amount_cents: intent.amount,
      promo_code: md.promo_code || null,
      payment_intent_id: intent.id,
    })
    if (!insErr && md.promo_code) {
      await supabase.rpc('oracle_redeem_promo', { p_code: md.promo_code, p_force: true })
    }
    if (insErr && insErr.code !== '23505') console.error('[oracle] unlock log failed:', insErr.message)

    const reading = await writeReading(draw, cleanQuestion(body.question), LANGUAGE_NAMES[String(body.lang ?? 'fr')] || 'Français')
    return json(200, { ok: true, reading, draw })
  }

  // ── 4. UNLOCK-FREE : code promo à 100 % ──
  if (action === 'unlock-free') {
    const draw = sanitizeDraw(body.draw)
    if (!draw) return json(400, { error: 'invalid_draw' })
    const code = cleanCode(body.promoCode)
    const promo = await lookupPromo(supabase, code)
    if (!promo.valid) return json(400, { error: 'invalid_promo', message: PROMO_MESSAGES[promo.reason] })
    if (promo.discountPercent < 100) return json(400, { error: 'promo_not_free' })

    // Consommation atomique (refusée si le code vient d'être épuisé)
    const { data: redeemed, error: rpcErr } = await supabase.rpc('oracle_redeem_promo', { p_code: code, p_force: false })
    if (rpcErr) return json(500, { error: 'promo_redeem_failed', detail: rpcErr.message })
    if (!redeemed || redeemed.length === 0) {
      return json(400, { error: 'invalid_promo', message: PROMO_MESSAGES.exhausted })
    }

    const { error: insErr } = await supabase.from('oracle_unlocks').insert({
      kind: 'free',
      amount_cents: 0,
      promo_code: promo.code,
    })
    if (insErr) console.error('[oracle] unlock log failed:', insErr.message)

    const reading = await writeReading(draw, cleanQuestion(body.question), LANGUAGE_NAMES[String(body.lang ?? 'fr')] || 'Français')
    return json(200, { ok: true, reading, draw })
  }

  // ── 5. AD-START : jeton pour une pub récompensée AdMob (appli Android) ──
  if (action === 'ad-start') {
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    const nonce = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    const { error } = await supabase.from('oracle_ad_tokens').insert({ nonce })
    if (error) return json(500, { error: 'token_failed', detail: error.message })
    return json(200, { nonce })
  }

  // ── 6. UNLOCK-AD : la pub a été vue (confirmé par AdMob via oracle-admob-ssv) ──
  if (action === 'unlock-ad') {
    const nonce = typeof body.nonce === 'string' ? body.nonce.toLowerCase() : ''
    if (!/^[a-f0-9]{32,64}$/.test(nonce)) return json(400, { error: 'invalid_nonce' })
    const draw = sanitizeDraw(body.draw)
    if (!draw) return json(400, { error: 'invalid_draw' })

    const { data: token } = await supabase
      .from('oracle_ad_tokens')
      .select('nonce, created_at, rewarded_at, used_at')
      .eq('nonce', nonce)
      .maybeSingle()
    if (!token) return json(400, { error: 'invalid_nonce' })
    if (!token.rewarded_at) {
      // AdMob n'a pas (encore) confirmé : l'appli réessaie quelques secondes plus tard.
      return json(202, { pending: true, message: 'La confirmation de la pub n’est pas encore arrivée.' })
    }
    if (Date.now() - new Date(token.created_at).getTime() > 3600 * 1000) {
      return json(400, { error: 'expired', message: 'Ce déblocage a expiré : regardez une nouvelle pub.' })
    }
    // Consommation atomique : un jeton = une lecture
    const { data: used } = await supabase
      .from('oracle_ad_tokens')
      .update({ used_at: new Date().toISOString() })
      .eq('nonce', nonce)
      .is('used_at', null)
      .select('nonce')
    if (!used || used.length === 0) {
      return json(400, { error: 'already_used', message: 'Cette pub a déjà servi à une lecture.' })
    }

    const { error: insErr } = await supabase.from('oracle_unlocks').insert({ kind: 'ad', amount_cents: 0 })
    if (insErr) console.error('[oracle] unlock log failed:', insErr.message)

    const reading = await writeReading(draw, cleanQuestion(body.question), LANGUAGE_NAMES[String(body.lang ?? 'fr')] || 'Français')
    return json(200, { ok: true, reading, draw })
  }

  // ── 7. UNLOCK-PLAY : achat intégré consommable Google Play (0,99 €, appli Android) ──
  if (action === 'unlock-play') {
    const draw = sanitizeDraw(body.draw)
    if (!draw) return json(400, { error: 'invalid_draw' })
    const productId = typeof body.productId === 'string' ? body.productId.trim() : ''
    const purchaseToken = typeof body.purchaseToken === 'string' ? body.purchaseToken.trim() : ''
    if (productId !== 'lecture_marc') return json(400, { error: 'invalid_product' })
    if (purchaseToken.length < 20 || purchaseToken.length > 512) {
      return json(400, { error: 'invalid_purchase_token' })
    }

    // Vérification optionnelle auprès de Google Play Developer API si le compte de service est configuré
    const gpSaJson = Deno.env.get('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON') || ''
    if (gpSaJson) {
      try {
        const sa = JSON.parse(gpSaJson)
        const nowSec = Math.floor(Date.now() / 1000)
        const enc = (obj: unknown) =>
          btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
        const unsigned = `${enc({ alg: 'RS256', typ: 'JWT' })}.${enc({
          iss: sa.client_email,
          scope: 'https://www.googleapis.com/auth/androidpublisher',
          aud: 'https://oauth2.googleapis.com/token',
          iat: nowSec,
          exp: nowSec + 300,
        })}`
        const pem = String(sa.private_key || '')
          .replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s+/g, '')
        const keyBytes = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0))
        const cryptoKey = await crypto.subtle.importKey(
          'pkcs8',
          keyBytes,
          { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
          false,
          ['sign']
        )
        const sigBuf = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cryptoKey, new TextEncoder().encode(unsigned))
        const sig = btoa(String.fromCharCode(...new Uint8Array(sigBuf)))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, '')
        const tokRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${unsigned}.${sig}`,
        })
        const tokData = await tokRes.json()
        if (tokData.access_token) {
          const gpUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.jc69prod.cartesdemarc/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`
          const gpRes = await fetch(gpUrl, { headers: { Authorization: `Bearer ${tokData.access_token}` } })
          const gpData = await gpRes.json()
          if (!gpRes.ok || gpData.purchaseState !== 0) {
            return json(402, { error: 'play_purchase_invalid', message: 'Achat Google Play non validé.' })
          }
        }
      } catch (err) {
        console.warn('[oracle] Google Play API verification error:', err)
      }
    }

    // Anti-rejeu strict : un purchaseToken = une seule lecture (hash SHA-256 unique dans oracle_unlocks)
    const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(purchaseToken))
    const tokenHash = 'gp_' + Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 48)

    const { error: insErr } = await supabase.from('oracle_unlocks').insert({
      kind: 'paid',
      amount_cents: BASE_PRICE_CENTS,
      payment_intent_id: tokenHash,
    })
    if (insErr) {
      if (insErr.code === '23505') {
        return json(400, { error: 'already_used', message: 'Cet achat Google Play a déjà servi à une lecture.' })
      }
      console.error('[oracle] play unlock log failed:', insErr.message)
    }

    const reading = await writeReading(draw, cleanQuestion(body.question), LANGUAGE_NAMES[String(body.lang ?? 'fr')] || 'Français')
    return json(200, { ok: true, reading, draw })
  }

  return json(400, { error: 'unknown_action' })
}

// ── Statistiques (carte du monde de l'admin) ──
// Pays approximatif = centre de données Cloudflare qui a reçu la requête (fin de cf-ray, ex. « -CDG »).
// L'adresse IP n'est jamais stockée : elle sert seulement, avec le navigateur et la date du jour,
// à une empreinte hachée non réversible qui permet de compter les visiteurs uniques de la journée.
const LOGGED_ACTIONS = new Set(['quote', 'create-intent', 'unlock-paid', 'unlock-free', 'ad-start', 'unlock-ad', 'unlock-play'])
const popCache = new Map<string, string | null>()

async function logEvent(req: Request, action: string, status: number) {
  try {
    const pop = /-([A-Z]{3})$/.exec((req.headers.get('cf-ray') ?? '').trim())?.[1] ?? null
    const supabase = admin()
    let iso2: string | null = null
    if (pop) {
      if (!popCache.has(pop)) {
        const { data } = await supabase.from('geo_pops').select('iso2').eq('code', pop).maybeSingle()
        popCache.set(pop, data?.iso2 ?? null)
      }
      iso2 = popCache.get(pop) ?? null
    }
    const origin = req.headers.get('origin') ?? ''
    const platform = /^(https?|capacitor):\/\/localhost/i.test(origin) ? 'app' : 'web'
    const ip = (req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
    const day = new Date().toISOString().slice(0, 10)
    const raw = `${ip}|${req.headers.get('user-agent') ?? ''}|${day}|${SUPABASE_SERVICE_ROLE_KEY.slice(-24)}`
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
    const visitor = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 24)
    await supabase.from('oracle_events').insert({ action, platform, status, ok: status >= 200 && status < 300, pop, iso2, visitor })
  } catch (e) {
    console.warn('[oracle] stats :', (e as Error).message)
  }
}

serve(async (req: Request) => {
  let action = ''
  if (req.method === 'POST') {
    try { action = String((await req.clone().json())?.action ?? '') } catch { /* corps invalide : géré par handle */ }
  }
  const res = await handle(req)
  if (LOGGED_ACTIONS.has(action)) await logEvent(req, action, res.status)
  return res
})
