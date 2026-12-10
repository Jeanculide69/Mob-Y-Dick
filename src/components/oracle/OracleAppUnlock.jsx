/**
 * Déblocage dans l'appli Android : une courte vidéo récompensée (AdMob, vérifiée
 * par Google auprès de notre serveur) ou un code promo. Pas de Stripe dans
 * l'appli (règles Google Play pour le contenu numérique).
 */
import { useState } from 'react'
import OracleContact from './OracleContact'
import { callOracle } from './oracleClient'
import { retryAdUnlock, unlockWithRewardedAd } from './oracleNative'

export default function OracleAppUnlock({ draw, question, onUnlocked }) {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pendingNonce, setPendingNonce] = useState(null)
  const [showCode, setShowCode] = useState(false)
  const [code, setCode] = useState('')

  const watchAd = async () => {
    setBusy(true)
    setError('')
    try {
      const reading = await unlockWithRewardedAd({ draw, question, onStatus: setStatus })
      onUnlocked(reading)
    } catch (err) {
      if (err.nonce) setPendingNonce(err.nonce)
      setError(err.message || 'La vidéo n’a pas pu être lue.')
      setBusy(false)
      setStatus('')
    }
  }

  const retry = async () => {
    setBusy(true)
    setError('')
    try {
      onUnlocked(await retryAdUnlock({ nonce: pendingNonce, draw, question }))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const useCode = async (e) => {
    e.preventDefault()
    const c = code.trim().toUpperCase()
    if (!c) return
    setBusy(true)
    setError('')
    try {
      const q = await callOracle({ action: 'quote', promoCode: c })
      if (!q.promo?.valid) throw new Error(q.promo?.message || 'Code invalide.')
      if (q.priceCents !== 0) throw new Error('Ce code ne s’utilise que sur le site web.')
      const res = await callOracle({ action: 'unlock-free', draw, question, promoCode: c })
      onUnlocked(res.reading)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="oc-paywall">
      <div className="oc-paywall-head">
        <span className="oc-paywall-crystal" aria-hidden="true">🔮</span>
        <div>
          <h3>Séléné a vu bien plus que cela…</h3>
          <p>
            Regardez une courte vidéo et recevez la lecture complète : la réponse à votre question, chaque tas
            carte par carte, le moment où cela arrivera et le conseil de Séléné.
          </p>
        </div>
      </div>

      {pendingNonce ? (
        <button type="button" className="tc-cta-btn oc-pay-btn" onClick={retry} disabled={busy}>
          {busy ? 'Séléné se concentre…' : '✦ Recevoir ma lecture'}
        </button>
      ) : (
        <button type="button" className="tc-cta-btn oc-pay-btn" onClick={watchAd} disabled={busy}>
          {busy ? status || 'Un instant…' : '▶ Regarder une vidéo et lire'}
        </button>
      )}

      {!showCode ? (
        <button type="button" className="oc-link-btn" onClick={() => setShowCode(true)} disabled={busy}>
          J’ai un code promo
        </button>
      ) : (
        <form className="oc-code-form" onSubmit={useCode}>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CODE PROMO"
            maxLength={32}
            autoCapitalize="characters"
            autoComplete="off"
            aria-label="Code promo"
          />
          <button type="submit" className="oc-ghost-btn" disabled={busy || !code.trim()}>
            Valider
          </button>
        </form>
      )}

      {error && (
        <p className="oc-pay-error" role="alert">
          {error}
        </p>
      )}

      <p className="oc-pay-note">
        Lecture rédigée par IA via un service tiers · Nous ne conservons ni votre question ni votre tirage ·
        Divertissement uniquement.
      </p>
      <OracleContact prefix="Un souci avec votre lecture ?" />
    </div>
  )
}
