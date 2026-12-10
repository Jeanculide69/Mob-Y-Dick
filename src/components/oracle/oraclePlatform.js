// Détection de l'appli Android (Capacitor) et petits stockages locaux de l'oracle.
// Rien ici ne part sur un serveur : le journal et la graine de la carte du jour
// restent sur l'appareil de la personne.

/** Vrai dans l'appli Android « Les Cartes de Marc », faux sur le site web. */
export function isNativeApp() {
  return typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.())
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* stockage indisponible (navigation privée…) */
  }
}

// ─── Graine personnelle de la carte du jour ───
const SEED_KEY = 'oracle-device-seed'

export function deviceSeed() {
  let seed = readJson(SEED_KEY, null)
  if (typeof seed !== 'number') {
    const a = new Uint32Array(1)
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(a)
    else a[0] = Math.floor(Math.random() * 2 ** 32)
    seed = a[0]
    writeJson(SEED_KEY, seed)
  }
  return seed
}

// ─── Journal des lectures (sur l'appareil uniquement) ───
const JOURNAL_KEY = 'oracle-journal'
const JOURNAL_MAX = 30

export function readJournal() {
  const list = readJson(JOURNAL_KEY, [])
  return Array.isArray(list) ? list : []
}

/** Range une lecture dans le journal (id et date ajoutés ici). */
export function addToJournal(reading) {
  const now = Date.now()
  const entry = { id: String(now), at: now, reading }
  const list = readJournal().filter((e) => e.id !== entry.id)
  list.unshift(entry)
  writeJson(JOURNAL_KEY, list.slice(0, JOURNAL_MAX))
}

export function removeFromJournal(id) {
  writeJson(
    JOURNAL_KEY,
    readJournal().filter((e) => e.id !== id)
  )
}

export function clearJournal() {
  writeJson(JOURNAL_KEY, [])
}
