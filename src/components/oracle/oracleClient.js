// Outils côté navigateur pour l'Oracle : mélange, coupe, distribution en tas, appels serveur.
import { supabase } from '../../supabaseClient'
import { getOracleLang } from './oracleI18n'
import { ORACLE_DECK, canReverse, getCardByNumber } from '../../../supabase/functions/_shared/oracle/oracleDeck.js'
import { CARDS_PER_PILE, PILES, TOTAL_CARDS } from '../../../supabase/functions/_shared/oracle/oracleDraw.js'

function cryptoRandomBelow(max) {
  if (typeof window === 'undefined' || !window.crypto?.getRandomValues) {
    return Math.floor(Math.random() * max)
  }
  const limit = Math.floor(0x100000000 / max) * max
  const a = new Uint32Array(1)
  do {
    window.crypto.getRandomValues(a)
  } while (a[0] >= limit)
  return a[0] % max
}

/** Mélange de Fisher–Yates sur hasard cryptographique. */
export function shuffledDeck() {
  const out = ORACLE_DECK.map((c) => c.n)
  for (let i = out.length - 1; i > 0; i--) {
    const j = cryptoRandomBelow(i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Ordre dans lequel le consultant remplit les tas en choisissant ses cartes :
 * on commence par le cœur et la famille, on finit par soi-même (le centre de la croix).
 */
export const PICK_ORDER = ['amour', 'famille', 'projets', 'argent', 'vous']

/** Tas en cours de remplissage pour la n-ième carte choisie (0-based). */
export function pileForPick(index) {
  return PICK_ORDER[Math.min(Math.floor(index / CARDS_PER_PILE), PICK_ORDER.length - 1)]
}

/**
 * Le consultant tire une carte : elle part dans le tas en cours.
 * Une carte à double sens a une chance sur deux de sortir à l'envers.
 */
export function pickCard(n) {
  return { n, r: canReverse(getCardByNumber(n)) && cryptoRandomBelow(2) === 1 }
}

/** Range les 15 cartes choisies dans leurs tas. */
export function drawFromPicks(picks) {
  const piles = Object.fromEntries(PILES.map((p) => [p.key, []]))
  picks.forEach((card, i) => piles[pileForPick(i)].push(card))
  return { piles }
}

export { CARDS_PER_PILE, TOTAL_CARDS }

// Paiement en cours : gardé le temps de l'onglet, pour retrouver la lecture
// si la page est rechargée entre le paiement et l'affichage.
const PENDING_KEY = 'oracle-pending-payment'

export function savePendingPayment(value) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(value))
  } catch {
    /* stockage indisponible */
  }
}

export function readPendingPayment() {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null')
  } catch {
    return null
  }
}

export function clearPendingPayment() {
  try {
    sessionStorage.removeItem(PENDING_KEY)
  } catch {
    /* stockage indisponible */
  }
}

/** Appel à l'Edge Function `oracle-reading` avec message d'erreur lisible. */
export async function callOracle(body) {
  const { data, error } = await supabase.functions.invoke('oracle-reading', { body: { lang: getOracleLang(), ...body } })
  if (error) {
    let payload = null
    try {
      payload = await error.context.json()
    } catch {
      /* réponse non JSON */
    }
    const err = new Error(payload?.message || payload?.error || error.message || 'Erreur serveur')
    err.code = payload?.error
    throw err
  }
  return data
}
