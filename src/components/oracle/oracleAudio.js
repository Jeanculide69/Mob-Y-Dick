// Synthétiseur audio rituel + lecteur de boucle d'ambiance multi-pistes sans coupure (Web Audio API)

export const AMBIENT_TRACKS = [
  { id: 'voyage-zen', label: 'Voyage Zen', url: '/sounds/oracle-voyage-zen.mp3', duration: 91.428571 },
  { id: 'lofi-mystique', label: 'Lofi Mystique', url: '/sounds/oracle-lofi-mystique.mp3', duration: 98.461542 },
]

// Les pistes sont mixées autour de -15,6 / -17,3 dBFS RMS. 0,18 garde une ambiance
// de fond discrète sous les tintements des cartes.
const DEFAULT_AMBIENT_VOLUME = 0.18
const CROSSFADE_SEC = 2.5
const RELEASE_DELAY_MS = 400 // laisse le temps à la page suivante de l'oracle de reprendre la main
const SOUND_PREF_KEY = 'oracle-sound'
const MODE_PREF_KEY = 'oracle-ambient-mode'

const VALID_MODES = new Set(['auto', 'voyage-zen', 'lofi-mystique'])

let audioCtx = null
const ambientBuffers = new Map()
const ambientLoadings = new Map()
let ambientSource = null
let ambientGain = null
let ambientWanted = false
let ambientTargetVol = DEFAULT_AMBIENT_VOLUME
let releaseTimer = null
let nextTrackTimer = null
let playGeneration = 0
let trackStartedAt = 0
let activeTrackId = AMBIENT_TRACKS[0].id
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

function readModePref() {
  try {
    const saved = localStorage.getItem(MODE_PREF_KEY)
    return VALID_MODES.has(saved) ? saved : 'auto'
  } catch {
    return 'auto'
  }
}

let soundOn = typeof window === 'undefined' ? true : readSoundPref()
let ambientMode = typeof window === 'undefined' ? 'auto' : readModePref()

if (ambientMode !== 'auto') {
  activeTrackId = ambientMode
}

export function isSoundOn() {
  return soundOn
}

export function getAmbientMode() {
  return ambientMode
}

export function getActiveTrackId() {
  return activeTrackId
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

function getTrackById(trackId) {
  return AMBIENT_TRACKS.find((t) => t.id === trackId) || AMBIENT_TRACKS[0]
}

function getOtherTrackId(trackId) {
  return trackId === AMBIENT_TRACKS[0].id ? AMBIENT_TRACKS[1].id : AMBIENT_TRACKS[0].id
}

function clearNextTrackTimer() {
  if (nextTrackTimer !== null) {
    clearTimeout(nextTrackTimer)
    nextTrackTimer = null
  }
}

function fadeOutAndStop(ctx, src, gain, fadeSec) {
  if (!src || !gain || !ctx) return
  try {
    const now = ctx.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now)
    gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec)
    setTimeout(() => {
      try {
        src.stop()
        src.disconnect()
        gain.disconnect()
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

async function loadTrackBuffer(ctx, trackId) {
  if (ambientBuffers.has(trackId)) return ambientBuffers.get(trackId)
  if (!ambientLoadings.has(trackId)) {
    const track = getTrackById(trackId)
    const p = fetch(track.url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.arrayBuffer()
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        ambientBuffers.set(trackId, decoded)
        return decoded
      })
      .catch((err) => {
        ambientLoadings.delete(trackId)
        console.warn(`Impossible de charger le son d’ambiance (${trackId}):`, err)
        return null
      })
    ambientLoadings.set(trackId, p)
  }
  return ambientLoadings.get(trackId)
}

function scheduleAutoNext(ctx, trackId, delayMs, gen) {
  clearNextTrackTimer()
  const nextId = getOtherTrackId(trackId)
  // Précharge la piste suivante en arrière-plan
  loadTrackBuffer(ctx, nextId)
  nextTrackTimer = setTimeout(() => {
    nextTrackTimer = null
    if (!ambientWanted || gen !== playGeneration || ambientMode !== 'auto') return
    playTrack(nextId, CROSSFADE_SEC, gen)
  }, Math.max(200, delayMs))
}

async function playTrack(trackId, fadeInSec, gen) {
  const ctx = getAudioContext()
  if (!ctx || !ambientWanted || gen !== playGeneration) return false

  const track = getTrackById(trackId)
  const buffer = await loadTrackBuffer(ctx, track.id)
  if (!buffer || !ambientWanted || gen !== playGeneration) return false

  const prevSrc = ambientSource
  const prevGain = ambientGain
  if (prevSrc && prevGain) {
    ambientSource = null
    ambientGain = null
    fadeOutAndStop(ctx, prevSrc, prevGain, fadeInSec)
  }

  const playDur = Math.min(track.duration, buffer.duration)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = ambientMode !== 'auto'
  source.loopStart = 0
  source.loopEnd = playDur

  const gain = ctx.createGain()
  const now = ctx.currentTime
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(ambientTargetVol, now + fadeInSec)

  source.connect(gain)
  gain.connect(ctx.destination)
  source.start(now)

  ambientSource = source
  ambientGain = gain
  trackStartedAt = now
  activeTrackId = track.id

  source.onended = () => {
    if (ambientSource === source) {
      ambientSource = null
      ambientGain = null
      notify()
    }
  }

  if (ambientMode === 'auto') {
    scheduleAutoNext(ctx, track.id, (playDur - CROSSFADE_SEC) * 1000, gen)
  }

  notify()
  return true
}

/**
 * Change le mode d'ambiance ('auto' | 'voyage-zen' | 'lofi-mystique'),
 * le sauvegarde et active le son si nécessaire.
 */
export async function setAmbientMode(mode) {
  if (!VALID_MODES.has(mode)) return
  ambientMode = mode
  try {
    localStorage.setItem(MODE_PREF_KEY, mode)
  } catch {
    /* stockage indisponible */
  }

  if (!soundOn) {
    soundOn = true
    try {
      sessionStorage.setItem(SOUND_PREF_KEY, 'on')
    } catch {
      /* stockage indisponible */
    }
  }

  if (ambientSource && ambientGain && audioCtx) {
    const targetId = mode === 'auto' ? activeTrackId : mode
    if (targetId !== activeTrackId) {
      playGeneration += 1
      clearNextTrackTimer()
      await playTrack(targetId, 1.0, playGeneration)
      return
    }
    // Même piste en cours : bascule entre boucle simple et alternance auto
    ambientSource.loop = mode !== 'auto'
    clearNextTrackTimer()
    if (mode === 'auto') {
      const track = getTrackById(activeTrackId)
      const buf = ambientBuffers.get(activeTrackId)
      const playDur = buf ? Math.min(track.duration, buf.duration) : track.duration
      const elapsed = Math.max(0, (audioCtx.currentTime - trackStartedAt) % playDur)
      scheduleAutoNext(audioCtx, activeTrackId, (playDur - elapsed - CROSSFADE_SEC) * 1000, playGeneration)
    }
    notify()
    return
  }

  notify()
  await startAmbientLoop()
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

  playGeneration += 1
  const gen = playGeneration
  const initialId = ambientMode === 'auto' ? activeTrackId : ambientMode
  return playTrack(initialId, 1.8, gen)
}

/** Coupe la boucle d'ambiance avec un fondu de sortie soyeux (0,65s). */
export function stopAmbientLoop(fadeSec = 0.65) {
  ambientWanted = false
  playGeneration += 1
  clearNextTrackTimer()
  if (!ambientSource || !ambientGain || !audioCtx) return

  const src = ambientSource
  const g = ambientGain
  ambientSource = null
  ambientGain = null
  notify()

  fadeOutAndStop(audioCtx, src, g, fadeSec)
}

export function isAmbientPlaying() {
  return Boolean(ambientSource && ambientWanted)
}
