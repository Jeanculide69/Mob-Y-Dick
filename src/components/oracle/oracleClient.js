// Outils côté navigateur pour l'Oracle : mélange, coupe, distribution en tas, appels serveur.
import { supabase } from '../../supabaseClient'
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
 * Coupe le paquet à l'endroit choisi puis distribue 15 cartes une à une
 * sur les 5 tas (comme à la main : une carte par tas, trois tours).
 * Chaque carte à double sens a une chance sur deux de sortir à l'envers.
 */
export function cutAndDeal(order, cutIndex) {
  const cut = [...order.slice(cutIndex), ...order.slice(0, cutIndex)]
  const piles = Object.fromEntries(PILES.map((p) => [p.key, []]))
  const dealt = []
  for (let i = 0; i < TOTAL_CARDS; i++) {
    const pile = PILES[i % PILES.length]
    const n = cut[i]
    const card = { n, r: canReverse(getCardByNumber(n)) && cryptoRandomBelow(2) === 1 }
    piles[pile.key].push(card)
    dealt.push({ ...card, pile: pile.key, round: Math.floor(i / PILES.length) })
  }
  return { draw: { piles }, dealt }
}

export { CARDS_PER_PILE }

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
  const { data, error } = await supabase.functions.invoke('oracle-reading', { body })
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
