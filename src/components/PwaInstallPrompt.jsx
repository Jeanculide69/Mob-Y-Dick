import { useEffect, useState } from 'react'
import { usePwaInstall } from '../utils/usePwaInstall'
import './PwaInstallPrompt.css'

const DISMISS_KEY = 'myd_pwa_banner_dismissed_at'
const DISMISS_TTL_MS = 14 * 24 * 60 * 60 * 1000

function isRecentlyDismissed() {
  try {
    const raw = window.localStorage?.getItem(DISMISS_KEY)
    if (!raw) return false
    const ts = Number(raw)
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_TTL_MS
  } catch {
    return false
  }
}

export default function PwaInstallPrompt({ activeTab }) {
  const { canInstall, iosGuideOpen, triggerInstall, closeIosGuide } = usePwaInstall()
  const [dismissed, setDismissed] = useState(isRecentlyDismissed)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 2500)
    return () => window.clearTimeout(timer)
  }, [])

  const handleDismiss = () => {
    try {
      window.localStorage?.setItem(DISMISS_KEY, String(Date.now()))
    } catch {
      // Stockage local indisponible
    }
    setDismissed(true)
  }

  const showBanner = canInstall && !dismissed && ready && activeTab === 'home'

  return (
    <>
      {showBanner && (
        <aside className="pwa-banner" aria-label="Installer l'application Mob-Y Dick">
          <img
            src="/icons/icon-192.png"
            alt="Mob-Y Dick"
            className="pwa-banner-icon"
            width={36}
            height={36}
          />
          <div className="pwa-banner-text">
            <strong>Mob-Y Dick</strong>
            <span>Accès direct depuis l&apos;écran d&apos;accueil</span>
          </div>
          <button
            type="button"
            className="btn btn-primary pwa-banner-install"
            onClick={triggerInstall}
          >
            Installer
          </button>
          <button
            type="button"
            className="pwa-banner-close"
            onClick={handleDismiss}
            aria-label="Fermer"
          >
            ✕
          </button>
        </aside>
      )}

      {iosGuideOpen && (
        <div
          className="pwa-ios-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-ios-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeIosGuide()
          }}
        >
          <div className="pwa-ios-modal">
            <button
              type="button"
              className="pwa-ios-close"
              onClick={closeIosGuide}
              aria-label="Fermer"
            >
              ✕
            </button>
            <div className="pwa-ios-header">
              <img
                src="/icons/icon-192.png"
                alt="Mob-Y Dick"
                className="pwa-ios-icon"
                width={44}
                height={44}
              />
              <div>
                <h3 id="pwa-ios-title">Installer Mob-Y Dick</h3>
                <p>Sur iPhone / iPad (Safari)</p>
              </div>
            </div>

            <ol className="pwa-ios-steps">
              <li>
                <span className="pwa-ios-num">1</span>
                <span>
                  Appuie sur le bouton <strong>Partager</strong>{' '}
                  <svg
                    className="pwa-ios-share-svg"
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 3v12" />
                    <path d="M7 8l5-5 5 5" />
                    <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
                  </svg>{' '}
                  dans la barre de Safari.
                </span>
              </li>
              <li>
                <span className="pwa-ios-num">2</span>
                <span>
                  Sélectionne <strong>« Sur l&apos;écran d&apos;accueil »</strong> puis appuie sur{' '}
                  <strong>Ajouter</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              className="btn btn-primary pwa-ios-done"
              onClick={closeIosGuide}
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  )
}
