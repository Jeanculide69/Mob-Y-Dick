// Synthétiseur audio rituel + lecteur de boucle d'ambiance sans coupure (Web Audio API)

const AMBIENT_URL = '/sounds/terre-et-ciel-ambiance.mp3'
// Le fichier est mixé fort (≈ -12 LUFS, niveau d'une chanson). 0,12 ≈ -18 dB
// → ≈ -30 LUFS : une ambiance de fond discrète, sous les sons des cartes.
const DEFAULT_AMBIENT_VOLUME = 0.12
const RELEASE_DELAY_MS = 400 // laisse le temps à la page suivante de l'oracle de reprendre la main
const SOUND_PREF_KEY = 'oracle-sound'

let audioCtx = null
let ambientBuffer = null
let ambientLoading = null
let ambientSource = null
let ambientGain = null
let ambientWanted = false
let ambientTargetVol = DEFAULT_AMBIENT_VOLUME
let releaseTimer = null
const listeners = new Set()

function notify() {
  listeners.forEach((fn) => fn())
}

/** Abonnement (useSyncExternalStore) aux changements lecture / préférence son. */
export function subscribeAudio(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// ─── Préférence « son actif / muet », partagée par toutes les pages de l'oracle ───
function readSoundPref() {
  try {
    return sessionStorage.getItem(SOUND_PREF_KEY) !== 'off'
  } catch {
    return true
  }
}

let soundOn = typeof window === 'undefined' ? true : readSoundPref()

export function isSoundOn() {
  return soundOn
}

export function setSoundOn(on) {
  soundOn = Boolean(on)
  try {
    sessionStorage.setItem(SOUND_PREF_KEY, soundOn ? 'on' : 'off')
  } catch {
    /* stockage indisponible */
  }
  if (soundOn) startAmbientLoop()
  else stopAmbientLoop(0.6)
  notify()
}

/** Une page de l'oracle s'affiche : annule un arrêt programmé (navigation interne). */
export function holdAmbient() {
  clearTimeout(releaseTimer)
  releaseTimer = null
}

/** Une page de l'oracle disparaît : arrête l'ambiance sauf si une autre page la reprend aussitôt. */
export function releaseAmbient() {
  clearTimeout(releaseTimer)
  releaseTimer = setTimeout(() => {
    releaseTimer = null
    stopAmbientLoop(0.5)
  }, RELEASE_DELAY_MS)
}

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function playTone(ctx, freq, startOffset, duration, peakGain, type = 'sine') {
  const now = ctx.currentTime + startOffset
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freq, now)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.04)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + duration + 0.05)
}

/** Son doux au lancement du tirage (frémissement cristallin) */
export function playShuffleChime() {
  const ctx = getAudioContext()
  if (!ctx) return
  try {
    playTone(ctx, 392.0, 0.0, 0.45, 0.04, 'sine')     // Sol4
    playTone(ctx, 523.25, 0.14, 0.5, 0.035, 'sine')   // Do5
    playTone(ctx, 659.25, 0.28, 0.6, 0.03, 'triangle') // Mi5
  } catch {
    // Ignore si l'autoplay audio est bloqué par le navigateur
  }
}

/** Accord céleste ascendant pour la carte OUI */
export function playOuiReveal() {
  const ctx = getAudioContext()
  if (!ctx) return
  try {
    playTone(ctx, 523.25, 0.0, 1.5, 0.055, 'sine')     // Do5
    playTone(ctx, 659.25, 0.07, 1.6, 0.045, 'sine')    // Mi5
    playTone(ctx, 783.99, 0.14, 1.8, 0.04, 'sine')     // Sol5
    playTone(ctx, 1046.5, 0.22, 2.0, 0.025, 'triangle') // Do6
  } catch {
    // noop
  }
}

/** Résonance profonde de bol tibétain pour la carte MÉDITE */
export function playMediteReveal() {
  const ctx = getAudioContext()
  if (!ctx) return
  try {
    playTone(ctx, 220.0, 0.0, 2.1, 0.065, 'sine')     // La3 (ancrage)
    playTone(ctx, 329.63, 0.08, 1.9, 0.04, 'sine')    // Mi4 (quinte)
    playTone(ctx, 440.0, 0.16, 1.8, 0.025, 'triangle') // La4 (harmonique)
  } catch {
    // noop
  }
}

// ─── Boucle d'ambiance moderne & relaxante (gapless Web Audio API) ───

async function loadAmbientBuffer(ctx) {
  if (ambientBuffer) return ambientBuffer
  if (!ambientLoading) {
    ambientLoading = fetch(AMBIENT_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.arrayBuffer()
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        ambientBuffer = decoded
        return decoded
      })
      .catch((err) => {
        ambientLoading = null
        console.warn('Impossible de charger le son d’ambiance:', err)
        return null
      })
  }
  return ambientLoading
}

/**
 * Lance la boucle d'ambiance avec un fondu d'entrée doux (1,8s).
 * Doit être appelé suite à une interaction utilisateur (clic / touche).
 */
export async function startAmbientLoop(volume = DEFAULT_AMBIENT_VOLUME) {
  ambientWanted = true
  ambientTargetVol = volume

  const ctx = getAudioContext()
  if (!ctx) return false

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume()
    }
  } catch {
    return false
  }

  // Si déjà en lecture, remonte simplement le volume en douceur
  if (ambientSource && ambientGain) {
    const now = ctx.currentTime
    ambientGain.gain.cancelScheduledValues(now)
    ambientGain.gain.setValueAtTime(Math.max(0.0001, ambientGain.gain.value), now)
    ambientGain.gain.linearRampToValueAtTime(ambientTargetVol, now + 0.9)
    return true
  }

  const buffer = await loadAmbientBuffer(ctx)
  if (!buffer || !ambientWanted) return false

  // Double sécurité si un autre appel a déjà créé la source pendant le fetch
  if (ambientSource) return true

  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = true
  // Bouclage exact sur les 48,000s (évite tout éventuel résidu d'encodage MP3)
  source.loopStart = 0
  source.loopEnd = Math.min(48.0, buffer.duration)

  const gain = ctx.createGain()
  const now = ctx.currentTime
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(ambientTargetVol, now + 1.8)

  source.connect(gain)
  gain.connect(ctx.destination)
  source.start(now)

  ambientSource = source
  ambientGain = gain
  source.onended = () => {
    if (ambientSource === source) {
      ambientSource = null
      ambientGain = null
      notify()
    }
  }
  notify()
  return true
}

/** Coupe la boucle d'ambiance avec un fondu de sortie soyeux (0,65s). */
export function stopAmbientLoop(fadeSec = 0.65) {
  ambientWanted = false
  if (!ambientSource || !ambientGain || !audioCtx) return

  const src = ambientSource
  const g = ambientGain
  ambientSource = null
  ambientGain = null
  notify()

  try {
    const now = audioCtx.currentTime
    g.gain.cancelScheduledValues(now)
    g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now)
    g.gain.linearRampToValueAtTime(0.0001, now + fadeSec)
    setTimeout(() => {
      try {
        src.stop()
        src.disconnect()
        g.disconnect()
      } catch {
        // déjà arrêté
      }
    }, Math.ceil(fadeSec * 1000) + 60)
  } catch {
    try {
      src.stop()
    } catch {
      // noop
    }
  }
}

export function isAmbientPlaying() {
  return Boolean(ambientSource && ambientWanted)
}
