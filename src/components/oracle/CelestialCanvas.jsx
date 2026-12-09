import { useEffect, useRef } from 'react'

/**
 * Toile atmosphérique "Terre & Ciel" :
 * - Moitié haute : étoiles scintillantes & poussière céleste dorée
 * - Moitié basse : braises d'argile / particules de terre lumineuses en lente ascension
 * Respecte prefers-reduced-motion et ne consomme quasiment aucun CPU.
 */
export default function CelestialCanvas({ mood = 'neutral' }) {
  const canvasRef = useRef(null)
  const moodRef = useRef(mood)

  useEffect(() => {
    moodRef.current = mood
  }, [mood])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let animId = 0
    let width = 0
    let height = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    // Étoiles célestes (haut)
    const starCount = Math.min(85, Math.max(42, Math.floor(width / 18)))
    const stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.68,
      r: 0.6 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      speed: 0.008 + Math.random() * 0.018,
      tint: Math.random() > 0.35 ? 'gold' : 'sky',
    }))

    // Braises / poussières d'or montantes (bas)
    const emberCount = Math.min(36, Math.max(18, Math.floor(width / 42)))
    const embers = Array.from({ length: emberCount }, () => ({
      x: Math.random() * width,
      y: height * (0.45 + Math.random() * 0.58),
      r: 0.9 + Math.random() * 2.1,
      vy: 0.14 + Math.random() * 0.32,
      vx: (Math.random() - 0.5) * 0.18,
      alpha: 0.15 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }))

    const draw = (t) => {
      ctx.clearRect(0, 0, width, height)
      const currentMood = moodRef.current

      // 1. Étoiles du Ciel
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed * 0.06 + s.phase))
        const boost = currentMood === 'oui' ? 1.25 : 1
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        if (s.tint === 'gold') {
          ctx.fillStyle = `rgba(246, 224, 170, ${Math.min(0.95, twinkle * 0.78 * boost)})`
        } else {
          ctx.fillStyle = `rgba(205, 226, 255, ${Math.min(0.9, twinkle * 0.68 * boost)})`
        }
        ctx.fill()
      }

      // 2. Particules chaudes de la Terre
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i]
        if (!reduceMotion) {
          e.y -= e.vy * (currentMood === 'shuffling' ? 2.4 : 1)
          e.x += e.vx + Math.sin(t * 0.001 + e.phase) * 0.12
          if (e.y < height * 0.25) {
            e.y = height + 10
            e.x = Math.random() * width
          }
          if (e.x < -10) e.x = width + 10
          if (e.x > width + 10) e.x = -10
        }

        const fade = Math.max(0, Math.min(1, (e.y - height * 0.25) / (height * 0.35)))
        const color =
          currentMood === 'oui'
            ? `rgba(246, 214, 134, ${e.alpha * fade})`
            : currentMood === 'medite'
            ? `rgba(232, 146, 98, ${e.alpha * fade * 1.15})`
            : `rgba(224, 168, 108, ${e.alpha * fade})`

        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.fill()
      }

      if (!reduceMotion) {
        animId = requestAnimationFrame(draw)
      }
    }

    animId = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="tc-canvas" aria-hidden="true" />
}
