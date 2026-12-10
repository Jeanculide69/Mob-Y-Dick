/**
 * Déblocage de la lecture de Séléné : 0,99 € par carte bancaire (Stripe)
 * ou code promo. Le prix est TOUJOURS recalculé par le serveur.
 */
import { useMemo, useState } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js'
import OracleAppUnlock from './OracleAppUnlock'
import OracleContact from './OracleContact'
import { isNativeApp } from './oraclePlatform'
import { callOracle, clearPendingPayment, savePendingPayment } from './oracleClient'

const PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || ''
// Pas de Stripe dans l'appli Android (règles Google Play) : on ne le charge que sur le web.
const stripePromise = PUBLISHABLE_KEY && !isNativeApp() ? loadStripe(PUBLISHABLE_KEY) : null
const BASE_PRICE = 99

const euros = (cents) => (cents / 100).toFixed(2).replace('.', ',') + ' €'

const CARD_OPTIONS = {
  style: {
    base: {
      fontSize: '16px',
      color: '#f6eee1',
      fontFamily: '"Inter", system-ui, sans-serif',
      '::placeholder': { color: 'rgba(246,238,225,0.45)' },
      iconColor: '#d9b061',
    },
    invalid: { color: '#f2b48e', iconColor: '#f2b48e' },
  },
  hidePostalCode: true,
}

function PaywallInner({ draw, question, onUnlocked }) {
  const stripe = useStripe()
  const elements = useElements()
  const [codeInput, setCodeInput] = useState('')
  const [quote, setQuote] = useState({ priceCents: BASE_PRICE, promo: null })
  const [checking, setChecking] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [cardComplete, setCardComplete] = useState(false)
  const [error, setError] = useState('')
  const [showCode, setShowCode] = useState(false)

  const appliedCode = quote.promo?.valid ? quote.promo.code : null
  const isFree = appliedCode && quote.priceCents === 0

  const applyCode = async (e) => {
    e?.preventDefault()
    const code = codeInput.trim().toUpperCase()
    if (!code) return
    setChecking(true)
    setError('')
    try {
      const q = await callOracle({ action: 'quote', promoCode: code })
      setQuote(q)
      if (!q.promo?.valid) setError(q.promo?.message || 'Code invalide.')
    } catch (err) {
      setError(err.message)
    } finally {
      setChecking(false)
    }
  }

  const removeCode = () => {
    setQuote({ priceCents: BASE_PRICE, promo: null })
    setCodeInput('')
    setError('')
  }

  const unlockFree = async () => {
    setProcessing(true)
    setError('')
    try {
      const res = await callOracle({ action: 'unlock-free', draw, question, promoCode: appliedCode })
      onUnlocked(res.reading)
    } catch (err) {
      setError(err.message)
      setProcessing(false)
    }
  }

  const pay = async (e) => {
    e.preventDefault()
    if (!stripe || !elements || !cardComplete) return
    setProcessing(true)
    setError('')
    try {
      const intent = await callOracle({ action: 'create-intent', draw, promoCode: appliedCode })
      savePendingPayment({ id: intent.paymentIntentId, question })
      const result = await stripe.confirmCardPayment(intent.clientSecret, {
        payment_method: { card: elements.getElement(CardElement) },
      })
      if (result.error) throw new Error(result.error.message || 'Paiement refusé')
      if (result.paymentIntent?.status !== 'succeeded') {
        throw new Error('Le paiement n’a pas abouti.')
      }
      const res = await callOracle({ action: 'unlock-paid', paymentIntentId: result.paymentIntent.id, question })
      clearPendingPayment()
      onUnlocked(res.reading)
    } catch (err) {
      setError(err.message || String(err))
      setProcessing(false)
    }
  }

  return (
    <div className="oc-paywall">
      <div className="oc-paywall-head">
        <span className="oc-paywall-crystal" aria-hidden="true">🔮</span>
        <div>
          <h3>Séléné a vu bien plus que cela…</h3>
          <p>
            La lecture complète, tas par tas et carte par carte : ce qui se trame en amour, en famille, dans vos
            projets et votre porte-monnaie, le moment où ça arrivera, et la réponse à votre question.
          </p>
        </div>
      </div>

      <div className="oc-price-line">
        <span>Lecture complète de Séléné</span>
        <strong>
          {appliedCode && quote.priceCents !== BASE_PRICE && <s>{euros(BASE_PRICE)}</s>}{' '}
          {isFree ? 'Offerte' : euros(quote.priceCents)}
        </strong>
      </div>

      {appliedCode ? (
        <p className="oc-code-applied">
          Code <strong>{appliedCode}</strong> appliqué (−{quote.promo.discountPercent} %)
          <button type="button" onClick={removeCode} disabled={processing}>
            retirer
          </button>
        </p>
      ) : showCode ? (
        <form className="oc-code-form" onSubmit={applyCode}>
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="CODE PROMO"
            maxLength={32}
            autoCapitalize="characters"
            autoComplete="off"
            aria-label="Code promo"
          />
          <button type="submit" className="oc-ghost-btn" disabled={checking || !codeInput.trim()}>
            {checking ? '…' : 'Appliquer'}
          </button>
        </form>
      ) : (
        <button type="button" className="oc-link-btn" onClick={() => setShowCode(true)}>
          J’ai un code promo
        </button>
      )}

      {isFree ? (
        <button type="button" className="tc-cta-btn oc-pay-btn" onClick={unlockFree} disabled={processing}>
          {processing ? 'Séléné se concentre…' : '✦ Recevoir ma lecture'}
        </button>
      ) : !stripePromise ? (
        <p className="oc-pay-error">Le paiement par carte est momentanément indisponible.</p>
      ) : (
        <form onSubmit={pay} className="oc-card-form">
          <div className="oc-card-wrap">
            <CardElement
              options={CARD_OPTIONS}
              onChange={(e) => {
                setCardComplete(e.complete)
                setError(e.error?.message || '')
              }}
            />
          </div>
          <button type="submit" className="tc-cta-btn oc-pay-btn" disabled={!stripe || processing || !cardComplete}>
            {processing ? 'Paiement en cours…' : `✦ Payer ${euros(quote.priceCents)} et lire`}
          </button>
        </form>
      )}

      {error && (
        <p className="oc-pay-error" role="alert">
          {error}
        </p>
      )}

      <p className="oc-pay-note">
        Paiement sécurisé par Stripe · Lecture rédigée par IA via un service tiers · Nous ne conservons ni
        votre question ni votre tirage · Service immédiat · Divertissement uniquement.
      </p>
      <OracleContact prefix="Un souci avec votre paiement ou votre lecture ?" />
    </div>
  )
}

export default function OraclePaywall(props) {
  const options = useMemo(
    () => ({
      appearance: {
        theme: 'night',
        variables: { colorPrimary: '#d9b061', colorBackground: '#0c172b', colorText: '#f6eee1' },
      },
    }),
    []
  )
  if (isNativeApp()) return <OracleAppUnlock {...props} />
  return (
    <Elements stripe={stripePromise} options={options}>
      <PaywallInner {...props} />
    </Elements>
  )
}
