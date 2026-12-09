/**
 * Lecture approfondie par IA embarquée — Gemini Nano intégré à Chrome (Prompt API).
 *
 * Le modèle tourne sur l'ordinateur du visiteur : aucune donnée envoyée, aucun coût serveur.
 * Disponible sur Chrome ordinateur récent (Windows / macOS / Linux) avec un GPU ou assez de RAM.
 * Partout ailleurs (mobile, Safari, Firefox…) cette fonction est simplement masquée et la
 * lecture locale de voyanteEngine.js reste la lecture principale.
 */

const LANG_OPTIONS = {
  expectedInputs: [{ type: 'text', languages: ['fr'] }],
  expectedOutputs: [{ type: 'text', languages: ['fr'] }],
}

const SYSTEM_PROMPT = `Tu es Séléné, une voyante française chaleureuse, intuitive et bienveillante, qui lit l'Oracle Terre & Ciel (32 cartes : 16 du Ciel, 16 de la Terre) en tirage en croix.
Règles :
- Tu vouvoies la personne. Ton ton est poétique, imagé, mais concret et rassurant.
- Tu t'appuies UNIQUEMENT sur les cartes et la lecture de base fournies ; tu n'inventes pas d'autres cartes.
- Tu relies les cartes entre elles et à la question, comme une vraie voyante qui raconte une histoire.
- Tu ne donnes jamais de certitude médicale, juridique ou financière, et tu ne prédis jamais de décès, de maladie ou de malheur grave.
- Tu termines par un conseil clair et une phrase d'encouragement.
- 250 à 350 mots, en paragraphes courts, sans titres ni listes, sans markdown.`

function getApi() {
  if (typeof window === 'undefined') return null
  return window.LanguageModel || null
}

/** @returns {Promise<'available'|'downloadable'|'downloading'|'unavailable'>} */
export async function getNanoAvailability() {
  const api = getApi()
  if (!api?.availability) return 'unavailable'
  try {
    return await api.availability(LANG_OPTIONS)
  } catch {
    return 'unavailable'
  }
}

/**
 * Génère la lecture approfondie en streaming.
 * @param {string} baseReadingText  lecture locale en texte brut (readingToPlainText)
 * @param {(fullText: string) => void} onText  appelé à chaque nouveau morceau avec le texte cumulé
 * @param {(progress: number) => void} [onDownload]  progression du téléchargement du modèle (0..1)
 * @param {AbortSignal} [signal]
 */
export async function streamDeepReading(baseReadingText, onText, onDownload, signal) {
  const api = getApi()
  if (!api) throw new Error('IA embarquée indisponible sur ce navigateur.')

  const session = await api.create({
    ...LANG_OPTIONS,
    initialPrompts: [{ role: 'system', content: SYSTEM_PROMPT }],
    signal,
    monitor(m) {
      m.addEventListener('downloadprogress', (e) => onDownload?.(e.loaded))
    },
  })

  try {
    const prompt = `Voici le tirage et sa lecture de base :\n\n${baseReadingText}\n\nApprofondis cette lecture comme le ferait une grande voyante, en t'adressant directement à la personne.`
    const stream = session.promptStreaming(prompt, { signal })
    let full = ''
    for await (const chunk of stream) {
      // Les versions récentes de Chrome envoient des deltas ; les anciennes, le texte cumulé.
      full = chunk.startsWith(full) && full.length > 0 ? chunk : full + chunk
      onText(full)
    }
    return full
  } finally {
    session.destroy?.()
  }
}
