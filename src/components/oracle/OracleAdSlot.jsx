import { useEffect, useRef, useState } from 'react'
import {
  ORACLE_ADSENSE_CLIENT,
  ORACLE_ADSENSE_ENABLED,
  ORACLE_AD_SLOTS,
} from './oracleAdsConfig'
import { isNativeApp } from './oraclePlatform'

let adsenseScriptPromise = null

function ensureAdSenseScriptLoaded() {
  if (typeof document === 'undefined') return Promise.resolve()
  const existing = document.querySelector(
    'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
  )
  if (existing) return Promise.resolve()
  if (adsenseScriptPromise) return adsenseScriptPromise

  adsenseScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script')
    script.async = true
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ORACLE_ADSENSE_CLIENT}`
    script.crossOrigin = 'anonymous'
    script.onload = () => resolve()
    script.onerror = () => resolve()
    document.head.appendChild(script)
  })
  return adsenseScriptPromise
}

/**
 * Composant d'emplacement publicitaire habillé aux couleurs "Terre & Ciel".
 * - Si ORACLE_ADSENSE_ENABLED = true : charge le script AdSense sur cette page uniquement
 *   et pousse la pub quand le conteneur possède une largeur réelle (anti availableWidth=0).
 * - Sinon (ou si non rempli) : affiche un écrin partenaire raffiné aux dimensions IAB réelles.
 */
export default function OracleAdSlot({
  slotKey,
  variant = 'leaderboard',
  className = '',
  compact = false,
}) {
  const config = ORACLE_AD_SLOTS[slotKey]
  const insRef = useRef(null)
  const [filled, setFilled] = useState(false)

  useEffect(() => {
    if (!ORACLE_ADSENSE_ENABLED || !config) return
    let cancelled = false
    let pushed = false
    let observer = null
    let mutationObs = null

    const tryPush = () => {
      const el = insRef.current
      if (!el || pushed || cancelled) return
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0) return
      try {
        ;(window.adsbygoogle = window.adsbygoogle || []).push({})
        pushed = true
      } catch {
        // AdSense déjà poussé ou bloqué par adblocker
      }
    }

    ensureAdSenseScriptLoaded().then(() => {
      if (cancelled) return
      const el = insRef.current
      if (!el) return

      mutationObs = new MutationObserver(() => {
        const status = el.getAttribute('data-ad-status')
        if (status === 'filled') setFilled(true)
      })
      mutationObs.observe(el, { attributes: true, attributeFilter: ['data-ad-status'] })

      tryPush()
      if (!pushed && typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(() => {
          tryPush()
          if (pushed && observer) observer.disconnect()
        })
        observer.observe(el)
      }
    })

    return () => {
      cancelled = true
      if (observer) observer.disconnect()
      if (mutationObs) mutationObs.disconnect()
    }
  }, [config])

  // Dans l'appli Android, AdSense est interdit : seules les pubs AdMob natives s'affichent.
  if (!config || isNativeApp()) return null

  return (
    <aside
      className={`tc-ad-frame tc-ad-${variant} ${compact ? 'tc-ad-compact' : ''} ${className}`}
      aria-label="Espace publicitaire"
      data-ad-slot-name={config.id}
    >
      <div className="tc-ad-badge-row">
        <span className="tc-ad-pill">Publicité</span>
        {!ORACLE_ADSENSE_ENABLED && <span className="tc-ad-meta">{config.label}</span>}
      </div>

      <div className="tc-ad-body">
        {ORACLE_ADSENSE_ENABLED && (
          <ins
            ref={insRef}
            className="adsbygoogle"
            style={{ display: 'block', width: '100%' }}
            data-ad-client={ORACLE_ADSENSE_CLIENT}
            data-ad-slot={config.adSlot}
            data-ad-format={config.format === 'autorelaxed' ? 'autorelaxed' : 'auto'}
            data-full-width-responsive="true"
          />
        )}

        {(!ORACLE_ADSENSE_ENABLED || !filled) && (
          <div className="tc-ad-placeholder">
            <span className="tc-ad-ornament" aria-hidden="true">
              ✦
            </span>
            <p className="tc-ad-ph-title">{config.fallbackTitle}</p>
            {!compact && <p className="tc-ad-ph-sub">{config.fallbackSubtitle}</p>}
          </div>
        )}
      </div>
    </aside>
  )
}
