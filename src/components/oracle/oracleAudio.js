// Synthétiseur audio rituel léger (Web Audio API pur — aucun fichier MP3 externe)

let audioCtx = null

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
