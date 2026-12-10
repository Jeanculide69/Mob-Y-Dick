/**
 * Déblocage dans l'appli Android :
 *   1. Achat intégré Google Play (0,99 €, sans publicité, lecture immédiate)
 *   2. Vidéo récompensée AdMob gratuite (vérifiée côté serveur par Google SSV)
 *   3. Code promo
 * Pas de Stripe dans l'appli (règles Google Play pour le contenu numérique).
 */
import { useEffect, useState } from 'react'
import OracleContact from './OracleContact'
import { callOracle } from './oracleClient'
import {
  getPlayProductInfo,
  retryAdUnlock,
  unlockWithPlayBilling,
  unlockWithRewardedAd,
} from './oracleNative'

export default function OracleAppUnlock({ draw, question, onUnlocked }) {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pendingNonce, setPendingNonce] = useState(null)
  const [showCode, setShowCode] = useState(false)
  const [code, setCode] = useState('')
  const [playPrice, setPlayPrice] = useState('0,99 €')

  useEffect(() => {
    let alive = true
    getPlayProductInfo().then((info) => {
      if (alive && info?.available && info.formattedPrice) {
        setPlayPrice(info.formattedPrice)
      }
    })
    return () => {
      alive = false
    }
  }, [])

  const buyWithGooglePlay = async () => {
    setBusy(true)
    setError('')
    try {
      const reading = await unlockWithPlayBilling({ draw, question, onStatus: setStatus })
      onUnlocked(reading)
    } catch (err) {
      const msg = err?.message || 'L’achat Google Play n’a pas pu aboutir.'
      // Si l'utilisateur a simplement fermé la feuille Google Play, on ne montre pas d'erreur rouge agressive
      if (err?.code !== 'USER_CANCELED' && !/annul/i.test(msg)) {
        setError(msg)
      }
      setBusy(false)
      setStatus('')
    }
  }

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
          <h3>Marc a vu bien plus que cela…</h3>
          <p>
            Débloquez immédiatement la lecture complète — sans pub avec Google Play ou gratuitement en regardant
            une courte vidéo : la réponse à votre question, chaque tas carte par carte, le moment et le conseil de Marc.
          </p>
        </div>
      </div>

      {pendingNonce ? (
        <button type="button" className="tc-cta-btn oc-pay-btn" onClick={retry} disabled={busy}>
          {busy ? 'Marc se concentre…' : '✦ Recevoir ma lecture'}
        </button>
      ) : (
        <div className="oc-app-unlock-options">
          <button
            type="button"
            className="tc-cta-btn oc-pay-btn"
            onClick={buyWithGooglePlay}
            disabled={busy}
          >
            {busy ? status || 'Un instant…' : `✦ Payer ${playPrice} · Sans pub`}
          </button>

          <div className="oc-or-sep" aria-hidden="true">
            <span>ou gratuitement</span>
          </div>

          <button
            type="button"
            className="oc-ghost-btn oc-pay-btn oc-ad-alt-btn"
            onClick={watchAd}
            disabled={busy}
          >
            {busy ? status || 'Un instant…' : '▶ Regarder une courte vidéo'}
          </button>
        </div>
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
        Paiement sécurisé par Google Play · Lecture rédigée par IA via un service tiers · Nous ne conservons ni
        votre question ni votre tirage · Divertissement uniquement.
      </p>
      <OracleContact prefix="Un souci avec votre paiement ou votre lecture ?" />
    </div>
  )
}
