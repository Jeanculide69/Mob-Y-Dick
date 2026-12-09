/**
 * « Madame Irma » — la voyante de l'Oracle Terre & Ciel.
 *
 * Moteur d'interprétation 100 % maison (aucune IA externe) qui lit un tirage
 * en croix de 5 tas × 3 cartes, carte par carte puis tas par tas, avec le
 * franc-parler théâtral d'une voyante de foire au grand cœur.
 *
 * Il tourne CÔTÉ SERVEUR (Edge Function `oracle-reading`) : la lecture complète
 * n'est envoyée qu'après un paiement validé ou un code promo valide.
 */

import { getCardByNumber } from './oracleDeck.js'
import {
  PILES,
  detectPileForQuestion,
  getMoonPhase,
  isClosedQuestion,
  mulberry32,
  pileCards,
  pileScore,
  pileTendency,
  seedFromDraw,
} from './oracleDraw.js'

const lc = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s)
const N = (c) => `« ${c.name} »${c.reversed ? ' (à l’envers)' : ''}`

function pick(rand, arr) {
  return arr[Math.floor(rand() * arr.length)]
}

const SEASON_WHEN = { printemps: 'au printemps', été: 'en été', automne: 'en automne', hiver: 'en hiver' }

// ─── Ouverture ──────────────────────────────────────────────────────────────
const INTROS_QUESTION = [
  (q) => `Entrez, entrez… Asseyez-vous, mon petit. Madame Irma a bien entendu votre question — « ${q} » — et les cartes aussi. La boule de cristal chauffe, les cinq tas sont posés en croix. Voyons ce qu’ils ont dans le ventre !`,
  (q) => `Ah, vous voilà ! Madame Irma vous attendait. « ${q} »… Mmmh, c’est une belle question, ça. J’ai battu les cartes trois fois, je les ai coupées de la main gauche, comme il se doit. Regardons ensemble.`,
  (q) => `Approchez, n’ayez pas peur. Madame Irma a lu votre question — « ${q} » — et je peux vous dire que les cartes avaient des choses à raconter. Cinq tas, quinze cartes : allons-y.`,
]

const INTROS_SILENT = [
  'Entrez, entrez… Vous avez gardé votre question pour vous ? Très bien, mon petit : Madame Irma n’a pas besoin qu’on lui dise, les cartes l’ont déjà entendue. Cinq tas, quinze cartes, une boule de cristal bien chaude. Allons-y !',
  'Ah, un mystère ! Votre question est restée dans votre cœur, et c’est parfait comme ça. Madame Irma a battu les cartes, les a coupées de la main gauche, et les cinq tas sont posés en croix. Regardons.',
]

// ─── Tas ────────────────────────────────────────────────────────────────────
const PILE_OPENERS = {
  amour: [
    'Commençons par le cœur, voulez-vous ? C’est toujours là que ça se passe…',
    'Le tas de l’Amour. Madame Irma pose la main dessus… ça palpite !',
    'Ah, l’amour… Voyons ce que les cartes ont à dire sur votre petit cœur.',
  ],
  famille: [
    'Passons à la famille, à la maison, à ceux qu’on aime sans les avoir choisis.',
    'Le tas de la Famille. Madame Irma sent déjà l’odeur du gratin du dimanche…',
    'Côté famille et proches, voyons voir qui s’agite autour de vous.',
  ],
  projets: [
    'Et maintenant, le travail et les projets. Retroussons nos manches !',
    'Le tas des Projets. Je vois des papiers, des idées, de l’ambition…',
    'Côté boulot et projets, la boule de cristal s’éclaircit…',
  ],
  argent: [
    'Parlons peu, parlons sous : le tas de l’Argent.',
    'L’Argent, maintenant. Madame Irma n’est pas vénale, mais elle regarde quand même…',
    'Voyons ce que vous réserve votre porte-monnaie, mon petit.',
  ],
  vous: [
    'Et au centre de la croix, il y a… vous. Votre état d’esprit, votre énergie, ce que vous portez en dedans.',
    'Le cœur de la croix, c’est vous-même. Madame Irma vous regarde droit dans les yeux…',
    'Au milieu de tout ça, il y a vous. Et ça, mon petit, c’est le plus important.',
  ],
}

const PERSON_IN_PILE = {
  amour: 'Dans votre vie amoureuse, cette personne compte, croyez-moi.',
  famille: 'Quelqu’un de la famille ou un proche, j’en mettrais ma main au feu.',
  projets: 'Dans le travail, cette personne aura son mot à dire.',
  argent: 'Elle a un rôle à jouer dans vos finances, en bien ou en moins bien.',
  vous: 'Et c’est peut-être aussi un miroir de vous-même…',
}

const SELF_IN_PILE = {
  amour: 'C’est vous ! En amour, tout dépend de ce que vous oserez faire.',
  famille: 'C’est vous ! Dans la famille, c’est vous qui tenez les fils en ce moment.',
  projets: 'C’est vous ! Vos projets n’avanceront que si vous prenez les commandes.',
  argent: 'C’est vous ! Côté argent, ce sont vos choix qui feront la différence.',
  vous: 'C’est vous, deux fois vous ! Rarement on se voit si clairement dans les cartes.',
}

function cardText(card, pile) {
  if (card.person) {
    return card.person.self ? SELF_IN_PILE[pile.key] : `${card.general} ${PERSON_IN_PILE[pile.key]}`
  }
  if (card.season) {
    return `Une carte de saison ! Ce qui se joue ici se décidera ${SEASON_WHEN[card.season.short]}.`
  }
  if (pile.domain !== 'general' && card[pile.domain]) return card[pile.domain]
  return card.general
}

const ROLE_LINES = [
  // 1re carte : ce qui est
  [
    (c, t) => `Je vois d’abord ${N(c)} : ${c.image}. ${t}`,
    (c, t) => `La première carte, c’est ${N(c)}. ${t}`,
    (c, t) => `Tout de suite, je tombe sur ${N(c)} — ${c.image}. ${t}`,
  ],
  // 2e carte : ce qui agit (selon sa couleur)
  {
    neg: [
      (c, t) => `Mais attention… à côté, il y a ${N(c)}. ${t}`,
      (c, t) => `Hmm, juste à côté, ${N(c)}. Madame Irma n’aime pas trop ça. ${t}`,
    ],
    pos: [
      (c, t) => `Et voilà ${N(c)} pour renforcer tout ça ! ${t}`,
      (c, t) => `Juste derrière, ${N(c)} — de bon augure, ça ! ${t}`,
    ],
    neutral: [
      (c, t) => `Puis vient ${N(c)}. ${t}`,
      (c, t) => `À côté, je vois ${N(c)}. ${t}`,
    ],
  },
  // 3e carte : ce qui vient
  [
    (c, t) => `Et pour finir ce tas, ${N(c)}. ${t}`,
    (c, t) => `La dernière carte, celle qui dit ce qui vient : ${N(c)}. ${t}`,
    (c, t) => `Et ce qui arrive ensuite, c’est ${N(c)}. ${t}`,
  ],
]

const PILE_VERDICTS = {
  radieux: [
    'Ah ! Ça, c’est un tas comme Madame Irma les aime ! Ça brille de partout.',
    'Quel tas, mes aïeux ! Si tous mes clients avaient ça, je serais au chômage.',
  ],
  favorable: [
    'C’est un bon tas, ça. Rien de spectaculaire, mais le vent est avec vous.',
    'Plutôt encourageant, tout ça ! Madame Irma sourit.',
  ],
  mitige: [
    'Hmm… c’est mitigé. Ni tout blanc, ni tout noir : il faudra y mettre du vôtre.',
    'Un tas en demi-teinte. Rien n’est joué, et c’est plutôt une bonne nouvelle.',
  ],
  orageux: [
    'Ouh là… Madame Irma fronce les sourcils. Il y a de l’orage dans ce tas.',
    'Je ne vais pas vous mentir, mon petit : ce tas-là est chargé. Mais on ne se laisse pas abattre.',
  ],
}

function readPile(rand, draw, pile) {
  const cards = pileCards(draw, pile.key)
  const tendency = pileTendency(cards)
  const paragraphs = [pick(rand, PILE_OPENERS[pile.key])]

  cards.forEach((card, i) => {
    const t = cardText(card, pile)
    let line
    if (i === 1) {
      const mood = card.polarity < 0 ? 'neg' : card.polarity > 0 ? 'pos' : 'neutral'
      line = pick(rand, ROLE_LINES[1][mood])(card, t)
    } else {
      line = pick(rand, ROLE_LINES[i])(card, t)
    }
    paragraphs.push(line)
  })

  // Conclusion du tas
  const ending = [pick(rand, PILE_VERDICTS[tendency.tone])]
  const [first, , last] = cards
  if (first.polarity < 0 && last.polarity > 0) {
    ending.push('Mais voyez comme ça finit : après la pluie, le beau temps !')
  } else if (first.polarity > 0 && last.polarity < 0) {
    ending.push('Attention à ne pas vous endormir sur vos lauriers : la fin du tas est plus sombre que le début.')
  }
  // La carte la plus forte du tas donne le conseil
  const strongest = [...cards].reverse().reduce((a, b) => (Math.abs(b.polarity) > Math.abs(a.polarity) ? b : a))
  ending.push(`Le conseil de Madame Irma pour ce tas : « ${strongest.conseil} »`)
  paragraphs.push(ending.join(' '))

  return {
    key: pile.key,
    label: pile.label,
    icon: pile.icon,
    tendency,
    score: pileScore(cards),
    cards: draw.piles[pile.key],
    paragraphs,
  }
}

// ─── Synthèse ───────────────────────────────────────────────────────────────
function readSynthesis(rand, draw, piles) {
  const lines = []
  const sorted = [...piles].sort((a, b) => b.score - a.score)
  const best = sorted[0]
  const worst = sorted[sorted.length - 1]
  const all = PILES.flatMap((p) => pileCards(draw, p.key))

  lines.push(
    `Si je regarde la croix tout entière, votre étoile brille surtout du côté ${best.key === 'vous' ? 'de votre propre énergie' : `« ${best.label} »`}.` +
      (worst.score < 0 && worst.key !== best.key
        ? ` Le point sensible, c’est « ${worst.label} » : c’est là qu’il faudra veiller au grain.`
        : ' Et franchement, aucun tas ne m’inquiète vraiment.')
  )

  const people = all.filter((c) => c.person && !c.person.self)
  if (people.length >= 2) {
    lines.push(
      `Je vois du monde autour de vous : ${people.map((p) => p.person.who).join(', ')}. Votre histoire ne s’écrit pas toute seule, mon petit.`
    )
  }
  if (all.some((c) => c.person?.self)) {
    lines.push('Votre propre carte est sortie : vous êtes le personnage principal de ce qui va se jouer.')
  }
  if (all.some((c) => c.id === 'sceau')) {
    lines.push('Et le Sceau est sorti ! Ce que Madame Irma vous dit là, ce n’est pas du vent : c’est confirmé, c’est du solide.')
  }

  const ciel = all.filter((c) => c.realm === 'ciel').length
  const terre = all.length - ciel
  if (ciel >= 10) {
    lines.push(`Beaucoup de cartes du Ciel (${ciel} sur 15) : tout peut aller très vite, par un signe, un message, une rencontre.`)
  } else if (terre >= 10) {
    lines.push(`Beaucoup de cartes de la Terre (${terre} sur 15) : ce sont la patience et les actes concrets qui paieront.`)
  }

  const heavy = all.filter((c) => c.polarity <= -2).length
  const bright = all.filter((c) => c.polarity >= 2).length
  if (heavy >= 5) {
    lines.push('Il y a des cartes lourdes dans votre jeu, je ne vous le cache pas. Mais Madame Irma l’a vu cent fois : c’est souvent juste avant l’aube que la nuit est la plus noire.')
  } else if (bright >= 5) {
    lines.push('Et que de belles cartes ! Il y a longtemps que Madame Irma n’avait pas vu une croix aussi lumineuse.')
  }
  return lines
}

function readAnswer(question, piles) {
  if (!question) return null
  const focusKey = detectPileForQuestion(question)
  const focus = piles.find((p) => p.key === focusKey)
  const vous = piles.find((p) => p.key === 'vous')
  const total = piles.reduce((s, p) => s + p.score, 0)
  const score = focus.score + (focusKey === 'vous' ? 0 : vous.score * 0.5) + total / 6

  if (isClosedQuestion(question)) {
    if (score >= 3) return { tone: 'oui', label: 'C’est oui !', text: `Pour votre question, c’est le tas « ${focus.label} » qui parle le plus fort, et il dit oui. Oui, mon petit, sans hésiter !` }
    if (score >= 1) return { tone: 'plutot-oui', label: 'Plutôt oui', text: `Le tas « ${focus.label} » penche vers le oui… à condition que vous y mettiez du vôtre. Madame Irma y croit.` }
    if (score > -1.5) return { tone: 'pas-encore', label: 'Pas encore', text: `Le tas « ${focus.label} » hésite. La réponse se dessine, mais elle n’est pas encore mûre : laissez-lui un peu de temps.` }
    return { tone: 'non', label: 'Pas pour l’instant', text: `Le tas « ${focus.label} » ne dit pas oui, pas aujourd’hui. Mais un non d’aujourd’hui n’est jamais un non pour toujours, mon petit.` }
  }
  return {
    tone: focus.tendency.tone,
    label: focus.tendency.label,
    text: `Pour votre question, c’est le tas « ${focus.label} » qui parle le plus fort : il est ${lc(focus.tendency.label)}. Relisez-le bien, tout y est.`,
  }
}

function readTiming(draw, moon) {
  const all = PILES.flatMap((p) => pileCards(draw, p.key))
  const seasons = all.filter((c) => c.season)
  if (all.some((c) => c.id === 'troislunes')) {
    return 'Les Trois Croissants sont sortis : quelque chose d’important arrive très bientôt, dans les jours qui viennent. Tenez-vous prêt !'
  }
  if (seasons.length === 1) {
    return `Une carte de saison date les choses : ça se passera ${SEASON_WHEN[seasons[0].season.short]}, dans un délai de trois mois environ.`
  }
  if (seasons.length > 1) {
    const spans = ['', '', 'six mois environ', 'neuf mois environ', 'au moins un an']
    return `Plusieurs saisons sont sorties (${seasons.map((s) => s.season.short).join(', ')}) : il faudra être patient, ${spans[Math.min(seasons.length, 4)]}.`
  }
  if (moon.key === 'nouvelle') {
    return `Vous me consultez sous ${moon.label} : le moment idéal pour semer une intention. Les premiers signes devraient se montrer avant la prochaine Pleine Lune, d’ici ${moon.daysToFull} jours.`
  }
  if (moon.waxing) {
    return `La Lune est croissante : elle fait grandir ce qui commence. Guettez les signes jusqu’à la Pleine Lune, dans ${moon.daysToFull} jour${moon.daysToFull > 1 ? 's' : ''}.`
  }
  if (moon.key === 'pleine') {
    return `Vous me consultez sous ${moon.label} : les émotions débordent et les vérités remontent. Ce qui doit se savoir se saura vite.`
  }
  return `La Lune décroît : c’est le temps de lâcher ce qui pèse. Le renouveau viendra avec la prochaine Nouvelle Lune, dans ${moon.daysToNew} jour${moon.daysToNew > 1 ? 's' : ''} environ.`
}

const CLOSINGS = [
  'Madame Irma a parlé ! Revenez me voir quand la Lune aura tourné… et n’oubliez pas : les cartes montrent le chemin, mais c’est vous qui tenez le volant.',
  'Voilà, mon petit, c’est tout ce que les cartes ont voulu dire aujourd’hui. Gardez ce qui vous parle, et laissez le reste aux étoiles. Madame Irma vous embrasse !',
  'La boule de cristal refroidit, la séance est terminée. Prenez soin de vous, et revenez me raconter… Madame Irma se trompe rarement, mais elle adore qu’on lui donne raison !',
]

/**
 * Lecture complète d'un tirage.
 * @param {{ draw: {piles: Record<string, {n:number, r:boolean}[]>}, question?: string, date?: Date }} input
 */
export function readIrma({ draw, question = '', date = new Date() }) {
  const q = (question || '').trim().slice(0, 240)
  const rand = mulberry32(seedFromDraw(draw))
  const moon = getMoonPhase(date)

  const intro = q ? pick(rand, INTROS_QUESTION)(q) : pick(rand, INTROS_SILENT)
  const piles = PILES.map((pile) => readPile(rand, draw, pile))
  const synthesis = readSynthesis(rand, draw, piles)
  const answer = readAnswer(q, piles)
  const timing = readTiming(draw, moon)

  // Conseil final : la meilleure carte du tas « Vous » + celle du tas de la question
  const vousCards = pileCards(draw, 'vous')
  const bestVous = vousCards.reduce((a, b) => (b.polarity > a.polarity ? b : a))
  const advice = `Si Madame Irma ne devait vous laisser qu’un conseil, ce serait celui-ci : « ${bestVous.conseil} »`

  return {
    version: 1,
    persona: 'Madame Irma',
    question: q || null,
    moon: { label: moon.label, symbol: moon.symbol },
    intro,
    piles,
    synthesis,
    answer,
    timing,
    advice,
    closing: pick(rand, CLOSINGS),
  }
}

export { getCardByNumber }
