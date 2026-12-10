/**
 * Lecture de Marc rédigée par Google Gemini (API gratuite), côté serveur.
 *
 * Gemini ne tire rien et n'invente aucune carte : on lui donne les 15 cartes
 * tirées, leur sens exact (jeu Terre & Ciel, significations Oracle Gé), leur
 * tas et la question. Il rédige une lecture qui RÉPOND à la question.
 *
 * Fiabilité : cascade de modèles + délai maximal. Si tout échoue (quota gratuit
 * épuisé, panne, réponse invalide), l'appelant garde la lecture du moteur
 * maison (marcEngine.js) : la personne a TOUJOURS sa lecture.
 */

import { CARDS_PER_PILE, PILES, detectPileForQuestion, isClosedQuestion, pileCards } from './oracleDraw.js'

export const DEFAULT_GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest']

const API = 'https://generativelanguage.googleapis.com/v1beta/models'
const ROLES = ['ce qui est', 'ce qui agit', 'ce qui vient']
const SEASON_WHEN = { printemps: 'au printemps', été: 'en été', automne: 'en automne', hiver: 'en hiver' }

const SYSTEM = `Tu es Marc, un grand-père sage et bienveillant qui lit les cartes depuis toujours. Tu as beaucoup vécu, tu parles avec calme, chaleur et un brin d'humour tendre, et tu dis les choses franchement, comme on conseille quelqu'un qu'on aime. Tu lis « Les Cartes de Marc », l'Oracle Terre & Ciel, en tirage en croix de 5 tas de 3 cartes.

RÈGLES ABSOLUES
- Tu t'appuies UNIQUEMENT sur les cartes fournies et leur sens fourni. Tu n'inventes aucune carte et tu ne contredis jamais leur sens.
- Dans chaque tas : 1re carte = ce qui est, 2e = ce qui agit, 3e = ce qui vient. Une carte « à l'envers » prend le sens indiqué.
- Tu RÉPONDS VRAIMENT à la question posée : d'abord une réponse claire et franche (oui, plutôt oui, pas encore, non…), puis le pourquoi en citant les cartes précises, les conditions, ce qu'il faut surveiller et le délai. Pas de langue de bois.
- Tu relies chaque tas à la question quand c'est pertinent.
- Tu vouvoies, en français. Tu parles à la première personne (« je vois… », « dans ma vie, j'ai appris que… »), avec des images simples de la nature : le jardin, les saisons, la terre, le ciel, la lune. Sans en abuser. Pas de familiarités (« mon petit », « mon chou »), pas de ton de voyante de foire.
- Interdits : annoncer une mort, une maladie, une grossesse ou un accident comme certains ; garantir un résultat financier, juridique ou médical ; pousser à une dépense, à quitter quelqu'un ou à arrêter un traitement. Une carte de deuil ou de santé se lit comme une fin de cycle ou un appel à prendre soin de soi.
- Aucun markdown, aucune liste, aucun titre dans les textes : des phrases.`

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    reponse: {
      type: 'OBJECT',
      properties: {
        verdict: { type: 'STRING', enum: ['oui', 'plutot-oui', 'pas-encore', 'non', 'ouvert'] },
        titre: { type: 'STRING' },
        texte: { type: 'STRING' },
      },
      required: ['verdict', 'titre', 'texte'],
    },
    intro: { type: 'STRING' },
    tas: {
      type: 'OBJECT',
      properties: Object.fromEntries(PILES.map((p) => [p.key, { type: 'STRING' }])),
      required: PILES.map((p) => p.key),
    },
    synthese: { type: 'STRING' },
    quand: { type: 'STRING' },
    conseil: { type: 'STRING' },
    conclusion: { type: 'STRING' },
  },
  required: ['reponse', 'intro', 'tas', 'synthese', 'quand', 'conseil', 'conclusion'],
}

function describeCard(card, pile, index) {
  const parts = [`${index + 1}. (${ROLES[index]}) « ${card.name} »${card.reversed ? ' — À L’ENVERS' : ''}`]
  if (card.person) {
    parts.push(card.person.self ? 'Sens : la personne qui consulte elle-même.' : `Sens : ${card.general}`)
  } else if (card.season) {
    parts.push(`Sens : carte de saison, l'événement se jouera ${SEASON_WHEN[card.season.short]} (≈ 3 mois).`)
  } else {
    parts.push(`Mots-clés : ${card.keywords.join(', ')}.`)
    parts.push(`Sens général : ${card.general}`)
    if (pile.domain !== 'general' && card[pile.domain]) parts.push(`Sens dans ce domaine : ${card[pile.domain]}`)
    parts.push(`Face sombre : ${card.ombre}`)
    parts.push(`Conseil de la carte : ${card.conseil}`)
  }
  return parts.join(' ')
}

export function buildGeminiPrompt({ draw, question, irma }) {
  const q = (question || '').trim()
  const focus = PILES.find((p) => p.key === detectPileForQuestion(q))
  const lines = []
  lines.push(q ? `QUESTION DU CONSULTANT : « ${q} »` : 'Le consultant a gardé sa question secrète : fais une lecture générale.')
  if (q) {
    lines.push(`Type de question : ${isClosedQuestion(q) ? 'fermée (attend un oui / non)' : 'ouverte'}. Tas le plus concerné : ${focus.label}.`)
  }
  lines.push('')
  for (const pile of PILES) {
    const cards = pileCards(draw, pile.key)
    const irmaPile = irma.piles.find((p) => p.key === pile.key)
    lines.push(`TAS « ${pile.label} » (${CARDS_PER_PILE} cartes, tendance calculée : ${irmaPile.tendency.label}) :`)
    cards.forEach((c, i) => lines.push(describeCard(c, pile, i)))
    lines.push('')
  }
  lines.push(`Indications de temps déjà calculées : ${irma.timing}`)
  lines.push('')
  lines.push(
    'À RÉDIGER (JSON) : "reponse" = la réponse directe à la question (titre court ≤ 6 mots, texte de 4 à 6 phrases qui tranche et justifie par les cartes ; verdict "ouvert" si pas de question fermée) ; ' +
      '"intro" = 2 phrases d’accueil ; "tas" = pour chaque tas 4 à 6 phrases qui lisent les 3 cartes dans l’ordre et les relient à la question ; ' +
      '"synthese" = 3 à 4 phrases sur l’ensemble de la croix ; "quand" = 2 phrases sur le délai ; "conseil" = 1 à 2 phrases ; "conclusion" = 1 phrase de clôture chaleureuse.'
  )
  return lines.join('\n')
}

function validText(s, min = 20) {
  return typeof s === 'string' && s.trim().length >= min
}

function validate(json) {
  if (!json || typeof json !== 'object') return false
  const r = json.reponse
  if (!r || !['oui', 'plutot-oui', 'pas-encore', 'non', 'ouvert'].includes(r.verdict)) return false
  if (!validText(r.titre, 2) || !validText(r.texte, 60)) return false
  if (!json.tas || PILES.some((p) => !validText(json.tas[p.key], 80))) return false
  return ['intro', 'synthese', 'quand', 'conseil', 'conclusion'].every((k) => validText(json[k], 10))
}

async function callModel({ model, apiKey, prompt, system = SYSTEM, timeoutMs }) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const generationConfig = {
      responseMimeType: 'application/json',
      responseSchema: SCHEMA,
      temperature: 0.9,
      maxOutputTokens: 8192,
    }
    if (model.startsWith('gemini-2.5')) generationConfig.thinkingConfig = { thinkingBudget: 512 }
    const resp = await fetch(`${API}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig,
      }),
      signal: controller.signal,
    })
    const data = await resp.json().catch(() => ({}))
    if (!resp.ok) return { ok: false, error: `${model}: HTTP ${resp.status} ${data.error?.status || ''}` }
    const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('')
    let json
    try {
      json = JSON.parse(text)
    } catch {
      return { ok: false, error: `${model}: JSON invalide (${data.candidates?.[0]?.finishReason || 'inconnu'})` }
    }
    if (!validate(json)) return { ok: false, error: `${model}: réponse incomplète` }
    return { ok: true, json, model }
  } catch (err) {
    return { ok: false, error: `${model}: ${err.name === 'AbortError' ? 'délai dépassé' : err.message}` }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Essaie les modèles dans l'ordre jusqu'à une réponse valide, dans la limite de `totalMs`.
 * @returns {Promise<{ok: true, reading: object, model: string, errors: string[]} | {ok: false, errors: string[]}>}
 */
// Langue de la lecture : par défaut le français ; sinon Marc écrit dans la langue choisie par le consultant.
function systemFor(language) {
  if (!language || language === 'Français') return SYSTEM
  return SYSTEM + `
LANGUE DE LA LECTURE
- Le consultant lit en ${language} : rédige TOUS les textes du JSON en ${language} (forme polie, même ton chaleureux), et non en français.
- Traduis naturellement le nom des cartes et des tas quand tu les cites. Les sens fournis sont en français : comprends-les, mais écris en ${language}.`
}

export async function geminiReading({ draw, question, irma, apiKey, language, models = DEFAULT_GEMINI_MODELS, totalMs = 45000 }) {
  if (!apiKey) return { ok: false, errors: ['pas de clé Gemini'] }
  const prompt = buildGeminiPrompt({ draw, question, irma })
  const deadline = Date.now() + totalMs
  const errors = []
  for (const model of models) {
    const left = deadline - Date.now()
    if (left < 4000) break
    const res = await callModel({ model, apiKey, prompt, system: systemFor(language), timeoutMs: Math.min(left, 30000) })
    if (res.ok) return { ok: true, reading: mergeIntoReading(irma, res.json, model), model, errors }
    errors.push(res.error)
  }
  return { ok: false, errors }
}

/** Remplace les textes de la lecture maison par ceux de Gemini (structure inchangée pour la page). */
export function mergeIntoReading(irma, g, model) {
  const verdict = g.reponse.verdict
  const answer = irma.question
    ? {
        tone: verdict === 'ouvert' ? irma.answer?.tone || 'mitige' : verdict,
        label: g.reponse.titre.trim(),
        text: g.reponse.texte.trim(),
      }
    : null
  return {
    ...irma,
    source: 'gemini',
    model,
    intro: g.intro.trim(),
    answer,
    piles: irma.piles.map((p) => ({ ...p, paragraphs: [g.tas[p.key].trim()] })),
    synthesis: [g.synthese.trim()],
    timing: g.quand.trim(),
    advice: g.conseil.trim(),
    closing: g.conclusion.trim(),
  }
}
