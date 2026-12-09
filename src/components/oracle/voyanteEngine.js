/**
 * « La Voyante » — moteur d'interprétation 100 % local (aucun serveur, aucune API, aucun coût).
 *
 * Elle lit un tirage en croix de l'Oracle Terre & Ciel en croisant :
 *   - le sens de chaque carte dans le domaine de la question (amour, travail, argent, général)
 *   - la position de la carte dans la croix (atout, obstacle, évolution, issue, synthèse)
 *   - les interactions entre cartes (renforcements, contradictions, carte qui revient)
 *   - l'équilibre Ciel / Terre du tirage
 *   - la phase réelle de la Lune au moment du tirage (calcul astronomique local)
 * Les tournures sont variées grâce à un générateur pseudo-aléatoire semé par le tirage :
 * un même tirage donne toujours le même texte, deux tirages ne se lisent jamais pareil.
 */

import { DECK_SIZE, canReverse, getCardByNumber, orientCard, REALMS } from './oracleDeck.js'

// ─── Positions du tirage en croix ───────────────────────────────────────────
export const CROSS_POSITIONS = [
  { key: 'pour', label: 'Ce qui vous porte', short: 'Atout', slot: 'left' },
  { key: 'contre', label: 'Ce qui vous freine', short: 'Obstacle', slot: 'right' },
  { key: 'evolution', label: 'Ce qui se prépare', short: 'Évolution', slot: 'top' },
  { key: 'issue', label: 'L’issue', short: 'Issue', slot: 'bottom' },
  { key: 'synthese', label: 'Le cœur de la question', short: 'Synthèse', slot: 'center' },
]

export const THEMES = {
  general: { label: 'Ma vie', icon: '✦' },
  amour: { label: 'Amour', icon: '❤' },
  travail: { label: 'Travail', icon: '⚒' },
  argent: { label: 'Argent', icon: '◈' },
}

// Débuts de mots (accents compris) — testés en début de mot uniquement.
const THEME_WORDS = {
  amour: [
    'amour', 'amoureu', 'couple', 'aime', 'aimer', 'ex!', 'relation', 'cœur', 'coeur', 'mari',
    'épou', 'epou', 'femme', 'homme', 'copain', 'copine', 'rencontr', 'séduction', 'seduction',
    'sentiment', 'reviendr', 'revenir', 'revient', 'retour', 'fidél', 'fidel', 'mariage', 'marier',
    'crush', 'célibat', 'celibat', 'rompre', 'rupture', 'chéri', 'cheri', 'âme sœur', 'ame soeur',
    'aimé', 'jaloux', 'jalouse', 'quitter', 'séparation', 'separation',
  ],
  travail: [
    'travail', 'boulot', 'job', 'emploi', 'poste', 'entretien', 'patron', 'chef', 'carrière',
    'carriere', 'projet', 'entreprise', 'examen', 'concours', 'étud', 'etud', 'formation',
    'collègue', 'collegue', 'cdi', 'cdd', 'stage', 'embauch', 'licenci', 'démission', 'demission',
    'promotion', 'bac', 'permis', 'diplôme', 'diplome', 'client', 'business', 'recrut', 'mutation',
    'reconversion', 'candidature',
  ],
  argent: [
    'argent', 'financ', 'prêt', 'pret', 'crédit', 'credit', 'salaire', 'achat', 'acheter', 'vente',
    'vendre', 'maison', 'appart', 'immobilier', 'dette', 'banque', 'héritage', 'heritage', 'loto',
    'loterie', 'investi', 'bourse', 'crypto', 'impôt', 'impot', 'loyer', 'budget', 'riche', 'payer',
    'rembours', 'gagner', 'gain', 'euros',
  ],
}

// « mot » = préfixe (amoureu → amoureux, amoureuse) ; « mot! » = mot exact (ex ≠ examen)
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

export function detectTheme(question) {
  const q = (question || '').trim()
  if (!q) return 'general'
  let best = 'general'
  let bestScore = 0
  for (const [theme, re] of Object.entries(THEME_PATTERNS)) {
    const matches = q.match(re)
    const score = matches ? matches.length : 0
    if (score > bestScore) {
      best = theme
      bestScore = score
    }
  }
  return best
}

function isClosedQuestion(question) {
  const q = (question || '').trim().toLowerCase()
  if (!q) return false
  return /^(est[- ]ce|est-il|est-elle|va[- ]t[- ]|vais[- ]je|dois[- ]je|puis[- ]je|faut[- ]il|aurai[- ]je|aura[- ]t|pourrai|pourra|peut[- ]il|peut[- ]elle|peut[- ]on|serai|sera[- ]t|m'aime|m’aime|a[- ]t[- ]il|a[- ]t[- ]elle|ai[- ]je|y a[- ]t)/.test(
    q
  )
}

// ─── Hasard ──────────────────────────────────────────────────────────────────
export function cryptoSeed() {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const a = new Uint32Array(1)
    window.crypto.getRandomValues(a)
    return a[0]
  }
  return Math.floor(Math.random() * 2 ** 32)
}

/** Sens de sortie d'une carte : une chance sur deux d'être renversée si la carte a un sens inversé. */
export function drawOrientation(card) {
  return canReverse(card) && cryptoRandomBelow(2) === 1
}

/** Mélange de Fisher–Yates sur hasard cryptographique (sans biais modulo). */
export function shuffleDeck(cards) {
  const out = [...cards]
  for (let i = out.length - 1; i > 0; i--) {
    const j = cryptoRandomBelow(i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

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

function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

// ─── Lune (calcul astronomique simplifié, précision ~½ jour) ────────────────
const SYNODIC_MONTH = 29.530588853
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) // nouvelle lune de référence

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

// ─── Tirage ─────────────────────────────────────────────────────────────────
/** Carte de synthèse : somme des 4 cartes réduite au jeu (méthode traditionnelle de la croix). */
export function computeSynthesisNumber(numbers) {
  const sum = numbers.reduce((a, b) => a + b, 0)
  const r = sum % DECK_SIZE
  return r === 0 ? DECK_SIZE : r
}

// ─── Textes ─────────────────────────────────────────────────────────────────
const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1)
const name = (card) => `« ${card.name} »${card.reversed ? ' (à l’envers)' : ''}`

const OPENINGS = {
  withQuestion: [
    'J’ai bien entendu votre question. Les cartes se sont posées en croix, et voici ce qu’elles me montrent.',
    'Votre question est posée, les cartes ont répondu. Respirez : je vous lis ce que je vois.',
    'Je tiens votre question au creux de la main. La croix est ouverte ; laissez-moi vous la raconter.',
  ],
  silent: [
    'Votre question est restée dans votre cœur, et c’est très bien ainsi : les cartes, elles, l’ont entendue.',
    'Vous avez gardé votre question en silence. La croix s’est formée autour d’elle ; voici ce qu’elle révèle.',
  ],
}

const THEME_INTRO = {
  amour: 'C’est le cœur qui parle dans ce tirage.',
  travail: 'Ce tirage parle de votre chemin professionnel et de vos projets.',
  argent: 'Ce tirage touche à vos ressources et à votre sécurité matérielle.',
  general: 'Ce tirage embrasse votre situation dans son ensemble.',
}

const POSITION_INTROS = {
  pour: [
    (c) => `À votre gauche, du côté de ce qui vous soutient, je vois ${name(c)} : ${c.image}.`,
    (c) => `Ce qui vous porte, c’est ${name(c)}. J’y vois ${c.image}.`,
    (c) => `Votre atout se nomme ${name(c)}. L’image est claire : ${c.image}.`,
  ],
  contre: [
    (c) => `À droite, ce qui vous freine : ${name(c)}.`,
    (c) => `L’obstacle prend la forme de ${name(c)}.`,
    (c) => `Du côté de ce qui résiste, je trouve ${name(c)}.`,
  ],
  evolution: [
    (c) => `Au-dessus de la croix, ce qui se prépare : ${name(c)}. Je vois ${c.image}.`,
    (c) => `Dans les semaines qui viennent, ${name(c)} s’annonce — ${c.image}.`,
    (c) => `Ce qui monte vers vous, c’est ${name(c)} : ${c.image}.`,
  ],
  issue: [
    (c) => `Et en bas, l’issue : ${name(c)}.`,
    (c) => `Pour l’aboutissement, les cartes ont choisi ${name(c)}.`,
    (c) => `L’issue de la situation repose sur ${name(c)}.`,
  ],
}

function pick(rand, arr) {
  return arr[Math.floor(rand() * arr.length)]
}

const PERSON_BRIDGES = {
  pour: 'Cette personne est un appui pour vous dans cette affaire.',
  contre: 'Cette personne freine la situation, consciemment ou non.',
  evolution: 'Cette personne va entrer en jeu dans les semaines qui viennent.',
  issue: 'Cette personne aura un rôle à jouer dans le dénouement.',
}

const SELF_BRIDGES = {
  pour: 'Votre meilleur atout, c’est vous : votre énergie et votre volonté.',
  contre: 'Ce qui vous freine, c’est vous-même. Vos doutes pèsent plus que les obstacles extérieurs.',
  evolution: 'Dans les semaines qui viennent, c’est à vous d’agir : rien ne bougera sans votre initiative.',
  issue: 'L’issue est entre vos mains : ce que vous déciderez fera la différence.',
}

function readPosition(rand, posKey, card, theme) {
  const domain = card[theme] || card.general
  const intro = pick(rand, POSITION_INTROS[posKey])(card)

  if (card.person) {
    return card.person.self
      ? `${intro} ${SELF_BRIDGES[posKey]}`
      : `${intro} ${domain} ${PERSON_BRIDGES[posKey]}`
  }

  if (card.season) {
    return `${intro} ${card.general}`
  }

  if (posKey === 'pour') {
    const bridge =
      card.polarity >= 1
        ? 'C’est une vraie force sur laquelle vous pouvez vous appuyer.'
        : card.polarity === 0
          ? 'Ce soutien est discret, mais il compte.'
          : 'Même une carte délicate peut servir : ici, elle vous oblige à regarder la situation en face, et c’est ce qui vous aidera.'
    return `${intro} ${domain} ${bridge}`
  }

  if (posKey === 'contre') {
    if (card.polarity <= -1) {
      return `${intro} ${domain} Et c’est là que se cache la vraie résistance. ${card.ombre}`
    }
    if (card.polarity === 0) {
      return `${intro} ${domain} Le frein tient en une phrase : ${lc(card.ombre)}`
    }
    return `${intro} C’est une carte lumineuse, alors ne la prenez pas comme un malheur : ce qui vous freine, c’est son excès ou son revers. ${card.ombre}`
  }

  if (posKey === 'evolution') {
    return `${intro} ${domain}`
  }

  // issue
  const tone =
    card.polarity >= 2
      ? 'C’est une très belle issue.'
      : card.polarity === 1
        ? 'L’issue est favorable.'
        : card.polarity === 0
          ? 'L’issue est entre vos mains : rien n’est écrit d’avance.'
          : card.polarity === -1
            ? 'L’issue demande de l’effort, mais elle n’est pas fermée.'
            : 'L’issue est éprouvante, et je préfère vous le dire franchement pour que vous puissiez vous y préparer.'
  return `${intro} ${domain} ${tone}`
}

function readSynthesis(rand, card, drawn, theme) {
  const repeat = drawn.find((d) => d.n === card.n)
  const lines = []
  lines.push(
    `Au centre de la croix, en additionnant les quatre cartes, apparaît la carte du cœur de votre question : ${name(card)}.`
  )
  if (repeat) {
    lines.push(
      card.person
        ? 'Elle était déjà sortie dans le tirage. Quand une carte revient au centre, c’est que le destin insiste : cette personne est vraiment la clé de tout.'
        : `Elle était déjà sortie dans le tirage. Quand une carte revient au centre, c’est que le destin insiste : ${lc(card.keywords[0])}, voilà la clé de tout.`
    )
  }
  lines.push(
    card.person || card.season ? card.general : `Ses mots sont ${card.keywords.join(', ')}. ${card.general}`
  )
  if (theme !== 'general' && card[theme]) lines.push(card[theme])
  return lines.join(' ')
}

function readInteractions(rand, cards) {
  const { pour, contre, evolution, issue } = cards
  const all = Object.values(cards)
  const notes = []

  if (all.some((c) => c.id === 'sceau')) {
    notes.push(
      'Le Sceau est sorti : ce n’est pas une simple tendance. Ce que les cartes voisines annoncent est confirmé, et arrivera.'
    )
  }
  const people = all.filter((c) => c.person && !c.person.self)
  if (people.length >= 2) {
    notes.push(
      `Plusieurs personnes entrent dans votre histoire (${people.map((p) => p.person.who).join(', ')}) : la situation ne dépend pas que de vous.`
    )
  }
  if (all.some((c) => c.person?.self)) {
    notes.push('Votre propre carte est sortie : vous êtes l’acteur principal de ce qui va se jouer.')
  }

  if (pour.polarity >= 1 && issue.polarity >= 1) {
    notes.push(
      `${pour.name} et ${issue.name} se répondent : ce qui vous porte aujourd’hui est précisément ce qui fera la réussite demain.`
    )
  }
  if (contre.polarity <= -2 && issue.polarity >= 1) {
    notes.push(
      `L’obstacle est sérieux, mais regardez : il ne l’emporte pas. À la fin, c’est ${issue.name} qui a le dernier mot, pas ${contre.name}.`
    )
  }
  if (contre.polarity <= -1 && issue.polarity <= -1) {
    notes.push(
      `${contre.name} et ${issue.name} parlent la même langue : tant que le frein n’est pas levé, la situation tournera en rond. C’est sur ce point précis qu’il faut agir.`
    )
  }
  if (evolution.polarity >= 2) {
    notes.push(`Avec ${evolution.name} au-dessus de vous, une vraie éclaircie se prépare.`)
  } else if (evolution.polarity <= -2) {
    notes.push(
      `${evolution.name} au-dessus de la croix annonce une période agitée avant le dénouement — elle passera.`
    )
  }
  if (pour.realm === issue.realm && pour.realm === evolution.realm) {
    notes.push(
      pour.realm === 'ciel'
        ? 'Les cartes du Ciel dominent le chemin : tout peut aller très vite, par un signe ou une rencontre.'
        : 'Les cartes de la Terre dominent le chemin : ce sont la patience et les actes concrets qui feront la différence.'
    )
  }
  return notes
}

function computeScore(cards) {
  const { pour, contre, evolution, issue, synthese } = cards
  const contrePenalty = contre.polarity < 0 ? contre.polarity * 0.8 : -0.3
  return (
    pour.polarity * 0.8 +
    contrePenalty +
    evolution.polarity * 1 +
    issue.polarity * 1.6 +
    synthese.polarity * 1.2
  )
}

function verdictFromScore(score, closed) {
  if (score >= 4) {
    return {
      tone: 'tres-favorable',
      label: closed ? 'Oui, clairement' : 'Très favorable',
      text: closed
        ? 'À votre question, les cartes répondent oui, et sans hésitation.'
        : 'L’énergie de ce tirage est franchement lumineuse.',
    }
  }
  if (score >= 1) {
    return {
      tone: 'favorable',
      label: closed ? 'Plutôt oui' : 'Favorable',
      text: closed
        ? 'Les cartes penchent vers le oui, à condition que vous fassiez votre part.'
        : 'La tendance est bonne : le vent vous est favorable.',
    }
  }
  if (score > -1.5) {
    return {
      tone: 'nuance',
      label: closed ? 'Pas encore' : 'Nuancé',
      text: closed
        ? 'La réponse n’est pas encore fixée : elle dépend de ce que vous ferez dans les prochaines semaines.'
        : 'Rien n’est joué : la situation peut basculer d’un côté comme de l’autre.',
    }
  }
  return {
    tone: 'delicat',
    label: closed ? 'Plutôt non, pour l’instant' : 'Délicat',
    text: closed
      ? 'Pour l’instant, les cartes ne disent pas oui. Ce n’est pas un non définitif : c’est un « pas comme ça, pas maintenant ».'
      : 'La période est exigeante ; les cartes vous demandent de la prudence.',
  }
}

const SEASON_WHEN = { printemps: 'au printemps', été: 'en été', automne: 'en automne', hiver: 'en hiver' }
const SEASON_SPAN = ['', 'dans un délai de trois mois environ', 'dans six mois environ', 'dans neuf mois environ', 'pas avant un an']

function readTiming(rand, cards, moon) {
  const { evolution } = cards
  const all = Object.values(cards)
  const seasons = [...new Map(all.filter((c) => c.season).map((c) => [c.n, c])).values()]
  const imminent = all.some((c) => c.id === 'troislunes')

  // Les cartes de saison datent l'événement ; plusieurs saisons allongent le délai.
  if (seasons.length) {
    const names = seasons.map((s) => s.season.name)
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names.at(-1)}` : names[0]
    const span = SEASON_SPAN[Math.min(seasons.length, 4)]
    return seasons.length === 1
      ? `Les cartes datent elles-mêmes l’événement : il se produira ${SEASON_WHEN[seasons[0].season.short]}, ${span}.${imminent ? ' Et les Trois Croissants pressent le mouvement : les premiers signes arrivent tout de suite.' : ''}`
      : `Plusieurs saisons sont sorties (${list}) : l’événement prendra du temps, ${span}. Il se dessinera entre ces saisons.`
  }

  if (imminent) {
    return 'Les Trois Croissants annoncent un événement imminent : ce sera très bientôt, dans les jours qui viennent.'
  }

  const speed =
    evolution.realm === 'ciel'
      ? 'Le mouvement est rapide : comptez en jours ou en semaines plutôt qu’en mois.'
      : 'Le mouvement est lent et sûr : il faudra plutôt quelques mois pour voir les choses s’installer.'

  let lunar
  if (moon.key === 'nouvelle') {
    lunar = `Vous tirez sous ${moon.label} : c’est le moment idéal pour poser une intention. Les premiers signes devraient apparaître avant la prochaine Pleine Lune, d’ici ${moon.daysToFull} jours environ.`
  } else if (moon.waxing) {
    lunar = `La Lune est croissante (${moon.label}) : elle amplifie ce qui commence. Surveillez les signes jusqu’à la Pleine Lune, dans ${moon.daysToFull} jour${moon.daysToFull > 1 ? 's' : ''}.`
  } else if (moon.key === 'pleine') {
    lunar = `Vous tirez sous ${moon.label} : les émotions sont à leur comble et les vérités remontent. Ce qui doit se révéler le fera très vite.`
  } else {
    lunar = `La Lune décroît (${moon.label}) : c’est un temps pour lâcher ce qui pèse. Le renouveau viendra avec la prochaine Nouvelle Lune, dans ${moon.daysToNew} jour${moon.daysToNew > 1 ? 's' : ''} environ.`
  }
  return `${speed} ${lunar}`
}

function readBalance(cards) {
  const all = Object.values(cards)
  const ciel = all.filter((c) => c.realm === 'ciel').length
  const terre = all.length - ciel
  if (ciel >= 4) {
    return `Presque toutes vos cartes viennent du Ciel (${ciel} sur 5) : votre situation se joue dans les pensées, les échanges et l’imprévu. Gardez les pieds sur terre.`
  }
  if (terre >= 4) {
    return `Presque toutes vos cartes viennent de la Terre (${terre} sur 5) : votre situation se joue dans le concret, le temps et les actes. Autorisez-vous aussi à rêver.`
  }
  return `Ciel et Terre s’équilibrent dans votre tirage (${ciel} Ciel, ${terre} Terre) : l’intuition et l’action devront avancer ensemble.`
}

const CLOSINGS = [
  'Les cartes éclairent un chemin, elles ne vous enferment jamais : c’est vous qui marchez.',
  'Gardez de ce tirage ce qui résonne en vous, et laissez le reste aux étoiles.',
  'Revenez vers ces cartes dans quelques semaines : vous verrez ce qui s’est accompli.',
]

/**
 * Lecture complète d'un tirage.
 * @param {{ question?: string, theme?: string, picks: {n: number, reversed?: boolean}[], seed: number, date?: Date }} input
 *   picks : les 4 cartes choisies dans l'ordre [pour, contre, evolution, issue], avec leur sens
 */
export function readCross({ question = '', theme, picks, seed, date = new Date() }) {
  const rand = mulberry32(seed || 1)
  const activeTheme = theme || detectTheme(question)
  const closed = isClosedQuestion(question)
  const moon = getMoonPhase(date)

  const numbers = picks.map((p) => p.n)
  const [pour, contre, evolution, issue] = picks.map((p) => orientCard(getCardByNumber(p.n), p.reversed))
  // La carte du centre se lit à l'endroit, sauf si elle revient : elle garde alors son sens de sortie
  const synthNumber = computeSynthesisNumber(numbers)
  const drawnTwin = [pour, contre, evolution, issue].find((c) => c.n === synthNumber)
  const synthese = drawnTwin || orientCard(getCardByNumber(synthNumber), false)
  const cards = { pour, contre, evolution, issue, synthese }

  const opening = [
    question.trim() ? pick(rand, OPENINGS.withQuestion) : pick(rand, OPENINGS.silent),
    THEME_INTRO[activeTheme],
  ].join(' ')

  const positions = ['pour', 'contre', 'evolution', 'issue'].map((key) => ({
    key,
    label: CROSS_POSITIONS.find((p) => p.key === key).label,
    card: cards[key],
    text: readPosition(rand, key, cards[key], activeTheme),
  }))

  const score = computeScore(cards)
  const verdict = verdictFromScore(score, closed)
  const interactions = readInteractions(rand, cards)

  return {
    theme: activeTheme,
    themeLabel: THEMES[activeTheme].label,
    closed,
    moon,
    cards,
    opening,
    positions,
    synthesis: {
      card: synthese,
      repeated: [pour, contre, evolution, issue].some((c) => c.n === synthese.n),
      text: readSynthesis(rand, synthese, [pour, contre, evolution, issue], activeTheme),
    },
    interactions,
    balance: readBalance(cards),
    timing: readTiming(rand, cards, moon),
    verdict,
    score: Math.round(score * 10) / 10,
    advice:
      synthese.n === issue.n
        ? synthese.conseil
        : `${synthese.conseil} Et ${name(issue)} ajoute : « ${issue.conseil} »`,
    closing: pick(rand, CLOSINGS),
  }
}

/** Version texte brut de la lecture (partage, copie, et contexte pour l'IA embarquée). */
export function readingToPlainText(reading, question) {
  const parts = []
  if (question?.trim()) parts.push(`Question : ${question.trim()}`)
  parts.push(`Domaine : ${reading.themeLabel}`)
  parts.push(
    `Cartes : ${reading.positions
      .map((p) => `${p.label} = ${p.card.name}${p.card.reversed ? ' (à l’envers)' : ''}`)
      .join(' ; ')} ; Synthèse = ${reading.synthesis.card.name}`
  )
  parts.push('', reading.opening)
  reading.positions.forEach((p) => parts.push('', p.text))
  parts.push('', reading.synthesis.text)
  reading.interactions.forEach((t) => parts.push(t))
  parts.push('', reading.balance, reading.timing)
  parts.push('', `Tendance : ${reading.verdict.label}. ${reading.verdict.text}`)
  parts.push(`Conseil : ${reading.advice}`)
  return parts.join('\n')
}

export { REALMS }
