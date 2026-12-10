// Carte du jour : une carte par jour et par appareil, stable toute la journée.
import { DECK_SIZE, canReverse, getCardByNumber, orientCard } from './oracleDeck.js'
import { getMoonPhase, mulberry32 } from './oracleDraw.js'

export function dayKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function hashString(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const OPENERS = [
  'Pour aujourd’hui, Séléné a tiré pour vous',
  'La Lune vous confie ce matin',
  'Votre carte du jour est',
  'Ce jour s’ouvre sous le signe de',
]

/** @returns {{ day: string, card: object, opener: string, moon: object, message: string }} */
export function dailyCard(seed, date = new Date()) {
  const day = dayKey(date)
  const rand = mulberry32(hashString(`${day}:${seed}`))
  const n = 1 + Math.floor(rand() * DECK_SIZE)
  const base = getCardByNumber(n)
  const card = orientCard(base, canReverse(base) && rand() < 0.5)
  const opener = OPENERS[Math.floor(rand() * OPENERS.length)]
  const moon = getMoonPhase(date)
  let message
  if (card.person) {
    message = card.person.self
      ? 'Aujourd’hui, c’est vous le cœur de tout : faites-vous confiance, la journée vous suivra.'
      : `${card.general} Soyez attentif à cette présence aujourd’hui.`
  } else if (card.season) {
    message = `Une carte de saison : ce que vous semez aujourd’hui portera ses fruits ${card.season.name === 'le printemps' ? 'au printemps' : card.season.short === 'été' ? 'en été' : `en ${card.season.short}`}.`
  } else {
    message = card.general
  }
  return { day, card, opener, moon, message, advice: card.conseil }
}
