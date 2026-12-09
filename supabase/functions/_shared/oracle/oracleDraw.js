/**
 * Oracle Terre & Ciel — règles du tirage en croix par tas (partagé site + serveur).
 *
 * 5 tas de 3 cartes disposés en croix :
 *            [ Projets ]
 *   [ Amour ] [ Vous ] [ Famille ]
 *            [ Argent ]
 *
 * Ce fichier est importé tel quel par le site (Vite) ET par l'Edge Function
 * Supabase (Deno) : JavaScript pur, aucune dépendance navigateur ou Node.
 */

import { DECK_SIZE, getCardByNumber, orientCard } from './oracleDeck.js'

export const CARDS_PER_PILE = 3

export const PILES = [
  { key: 'projets', label: 'Projets & travail', short: 'Projets', icon: '⚒', slot: 'top', domain: 'travail' },
  { key: 'amour', label: 'Amour', short: 'Amour', icon: '❤', slot: 'left', domain: 'amour' },
  { key: 'vous', label: 'Vous', short: 'Vous', icon: '✦', slot: 'center', domain: 'general' },
  { key: 'famille', label: 'Famille & proches', short: 'Famille', icon: '⌂', slot: 'right', domain: 'general' },
  { key: 'argent', label: 'Argent', short: 'Argent', icon: '◈', slot: 'bottom', domain: 'argent' },
]

export const PILE_KEYS = PILES.map((p) => p.key)
export const TOTAL_CARDS = PILES.length * CARDS_PER_PILE

/**
 * Valide un tirage reçu du client : 5 tas × 3 cartes, numéros 1..61 tous différents.
 * Retourne le tirage nettoyé, ou null s'il est invalide.
 */
export function sanitizeDraw(draw) {
  if (!draw || typeof draw !== 'object' || !draw.piles || typeof draw.piles !== 'object') return null
  const seen = new Set()
  const piles = {}
  for (const key of PILE_KEYS) {
    const pile = draw.piles[key]
    if (!Array.isArray(pile) || pile.length !== CARDS_PER_PILE) return null
    piles[key] = []
    for (const c of pile) {
      const n = Number(c?.n)
      if (!Number.isInteger(n) || n < 1 || n > DECK_SIZE || seen.has(n)) return null
      seen.add(n)
      piles[key].push({ n, r: Boolean(c?.r) })
    }
  }
  return { piles }
}

/** Cartes orientées d'un tas. */
export function pileCards(draw, key) {
  return draw.piles[key].map((c) => orientCard(getCardByNumber(c.n), c.r))
}

export function pileScore(cards) {
  return cards.reduce((sum, c) => sum + (c.polarity || 0), 0)
}

/** Tendance courte d'un tas (affichée gratuitement). */
export function pileTendency(cards) {
  const s = pileScore(cards)
  if (s >= 4) return { tone: 'radieux', label: 'Radieux', icon: '☀' }
  if (s >= 1) return { tone: 'favorable', label: 'Favorable', icon: '✧' }
  if (s > -2) return { tone: 'mitige', label: 'Mitigé', icon: '◐' }
  return { tone: 'orageux', label: 'Tourmenté', icon: '☁' }
}

// ─── Thème de la question ───────────────────────────────────────────────────
const THEME_WORDS = {
  amour: [
    'amour', 'amoureu', 'couple', 'aime', 'aimer', 'ex!', 'relation', 'cœur', 'coeur', 'mari',
    'épou', 'epou', 'copain', 'copine', 'rencontr', 'séduction', 'seduction', 'sentiment',
    'reviendr', 'revenir', 'revient', 'retour', 'fidél', 'fidel', 'mariage', 'marier', 'crush',
    'célibat', 'celibat', 'rompre', 'rupture', 'chéri', 'cheri', 'jaloux', 'jalouse', 'quitter',
    'séparation', 'separation',
  ],
  projets: [
    'travail', 'boulot', 'job', 'emploi', 'poste', 'entretien', 'patron', 'chef', 'carrière',
    'carriere', 'projet', 'entreprise', 'examen', 'concours', 'étud', 'etud', 'formation',
    'collègue', 'collegue', 'cdi', 'cdd', 'stage', 'embauch', 'licenci', 'démission', 'demission',
    'promotion', 'bac', 'permis', 'diplôme', 'diplome', 'client', 'business', 'recrut', 'mutation',
    'reconversion', 'candidature',
  ],
  argent: [
    'argent', 'financ', 'prêt', 'pret', 'crédit', 'credit', 'salaire', 'achat', 'acheter', 'vente',
    'vendre', 'immobilier', 'dette', 'banque', 'héritage', 'heritage', 'loto', 'loterie', 'investi',
    'bourse', 'crypto', 'impôt', 'impot', 'loyer', 'budget', 'riche', 'payer', 'rembours', 'gagner',
    'gain', 'euros',
  ],
  famille: [
    'famille', 'enfant', 'fils', 'fille', 'mère', 'mere', 'père', 'pere', 'maman', 'papa', 'parent',
    'frère', 'frere', 'sœur', 'soeur', 'bébé', 'bebe', 'grossesse', 'enceinte', 'grand-', 'oncle',
    'tante', 'cousin', 'maison', 'déménag', 'demenag',
  ],
}

const THEME_PATTERNS = Object.fromEntries(
  Object.entries(THEME_WORDS).map(([theme, words]) => [
    theme,
    new RegExp(
      `(?<!\\p{L})(?:${words
        .map((w) => (w.endsWith('!') ? `${w.slice(0, -1)}(?!\\p{L})` : `${w}\\p{L}*`))
        .join('|')})`,
      'giu'
    ),
  ])
)

/** Tas le plus concerné par la question (ou 'vous' par défaut). */
export function detectPileForQuestion(question) {
  const q = (question || '').trim()
  if (!q) return 'vous'
  let best = 'vous'
  let bestScore = 0
  for (const [key, re] of Object.entries(THEME_PATTERNS)) {
    const m = q.match(re)
    const score = m ? m.length : 0
    if (score > bestScore) {
      best = key
      bestScore = score
    }
  }
  return best
}

export function isClosedQuestion(question) {
  const q = (question || '').trim().toLowerCase()
  if (!q) return false
  // Question fermée (oui / non) : tournure interrogative n'importe où dans la phrase
  // (« Est-ce que… », « Mon ex va-t-il… », « Dois-je… », « …m'aime-t-il ? »)
  if (/^(est[- ]ce|est-il|est-elle|vais[- ]je|dois[- ]je|puis[- ]je|faut[- ]il|ai[- ]je|aurai[- ]je|serai[- ]je|pourrai[- ]je|y a[- ]t)/.test(q)) return true
  if (/(est[- ]ce que|-t-(il|elle|on|ils|elles)\b|\b(vais|dois|puis|aurai|serai|pourrai|ai)-je\b|\b(peut|doit|faut|sera|va|aura|pourra)-(il|elle|on)\b)/.test(q)) {
    // « Quand / Comment / Pourquoi / Combien… » restent des questions ouvertes
    return !/^(quand|comment|pourquoi|combien|quel|quelle|quels|quelles|qui|que|qu['’]|où|ou\b)/.test(q)
  }
  return false
}

// ─── Hasard semé (textes reproductibles pour un même tirage) ────────────────
export function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/** Graine stable dérivée du tirage. */
export function seedFromDraw(draw) {
  let h = 2166136261
  for (const key of PILE_KEYS) {
    for (const c of draw.piles[key]) {
      h ^= c.n * (c.r ? 131 : 7)
      h = Math.imul(h, 16777619)
    }
  }
  return h >>> 0
}

// ─── Lune (calcul astronomique simplifié, précision ~½ jour) ────────────────
const SYNODIC_MONTH = 29.530588853
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)

export function getMoonPhase(date = new Date()) {
  const days = (date.getTime() - REF_NEW_MOON) / 86400000
  const age = ((days % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH
  const phases = [
    [1.85, 'nouvelle', 'la Nouvelle Lune', '●'],
    [7.38, 'croissant', 'un premier croissant de Lune', '☽'],
    [9.23, 'premier-quartier', 'le Premier Quartier', '◐'],
    [14.77, 'gibbeuse-croissante', 'une Lune gibbeuse croissante', '◐'],
    [16.61, 'pleine', 'la Pleine Lune', '○'],
    [22.15, 'gibbeuse-decroissante', 'une Lune gibbeuse décroissante', '◑'],
    [23.99, 'dernier-quartier', 'le Dernier Quartier', '◑'],
    [SYNODIC_MONTH + 1, 'dernier-croissant', 'un dernier croissant de Lune', '☾'],
  ]
  const [, key, label, symbol] = phases.find(([limit]) => age < limit)
  const waxing = age < SYNODIC_MONTH / 2
  const daysToFull = Math.round((14.765 - age + SYNODIC_MONTH) % SYNODIC_MONTH)
  const daysToNew = Math.round((SYNODIC_MONTH - age) % SYNODIC_MONTH)
  return { age, key, label, symbol, waxing, daysToFull, daysToNew }
}
