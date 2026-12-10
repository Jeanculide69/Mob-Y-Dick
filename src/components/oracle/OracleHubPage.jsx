import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CelestialCanvas from './CelestialCanvas'
import OracleAdSlot from './OracleAdSlot'
import OracleContact from './OracleContact'
import OracleSoundButton from './OracleSoundButton'
import { useOracleHead } from './useOracleHead'
import { useOracleSound } from './useOracleSound'
import { CardOuiArt } from './CardArtwork'
import { OracleCardBack, OracleCardFace } from './OracleCardArt'
import { isNativeApp } from './oraclePlatform'
import { hideHomeBanner, privacyOptionsRequired, showAdPrivacyOptions, showHomeBanner } from './oracleNative'
import { DECK_SIZE, getCardByNumber } from '../../../supabase/functions/_shared/oracle/oracleDeck.js'
import { getMoonPhase } from '../../../supabase/functions/_shared/oracle/oracleDraw.js'
import './TerreEtCiel.css'
import './OracleCroix.css'
import './OracleHub.css'

function tiles(native) {
  return [
    {
      to: '/oracle/jour',
      kicker: 'Gratuit · chaque jour',
      title: 'La Carte du Jour',
      text: 'Chaque jour, une carte rien que pour vous et le message de Marc pour la journée.',
      cta: 'Retourner ma carte',
      art: 'jour',
    },
    {
      to: '/oracle/croix',
      kicker: native ? '15 cartes · Lecture offerte contre une courte vidéo' : '15 cartes · Lecture complète 0,99 €',
      title: 'La Croix des 5 Tas',
      text: 'Amour, Famille, Projets, Argent et Vous : vous choisissez quinze cartes, et Marc répond vraiment à votre question.',
      cta: 'Consulter Marc',
      art: 'croix',
      badge: 'Marc',
    },
    {
      to: '/oracle/oui-medite',
      kicker: '1 carte · Gratuit',
      title: 'Oui ou Médite',
      text: 'Une question fermée, une seule carte, une réponse immédiate : le Ciel dit oui, la Terre invite à méditer.',
      cta: 'Tirer ma carte',
      art: 'oui',
    },
  ]
}

function TileArt({ kind }) {
  if (kind === 'oui') {
    return (
      <div className="oh-art oh-art-single">
        <CardOuiArt />
      </div>
    )
  }
  if (kind === 'croix') {
    return (
      <div className="oh-art oh-art-fan">
        {[2, 1, 17].map((n, i) => (
          <div key={n} className="oh-fan-card" style={{ '--i': i }}>
            <OracleCardFace card={getCardByNumber(n)} />
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="oh-art oh-art-single">
      <OracleCardBack />
    </div>
  )
}

export default function OracleHubPage() {
  useOracleHead('Les Cartes de Marc — Choisissez votre tirage')
  const { soundEnabled, ambientPlaying, toggleSound } = useOracleSound()
  const native = isNativeApp()
  const moon = getMoonPhase()

  const [privacyButton, setPrivacyButton] = useState(false)

  // Appli : bannière AdMob discrète, uniquement sur l'accueil
  useEffect(() => {
    if (!native) return
    showHomeBanner()
    privacyOptionsRequired().then(setPrivacyButton)
    return () => {
      hideHomeBanner()
    }
  }, [native])

  return (
    <div className={`tc-root tc-mood-neutral oc-root ${native ? 'oc-native' : ''}`}>
      <div className="tc-backdrop" aria-hidden="true" />
      <div className="tc-horizon-glow" aria-hidden="true" />
      <div className="tc-grain" aria-hidden="true" />
      <CelestialCanvas mood="neutral" />

      <header className="tc-header">
        <div className="tc-brand">
          <span className="tc-brand-sigil" aria-hidden="true">☾</span>
          <span className="tc-brand-name">LES CARTES DE MARC</span>
          <span className="tc-brand-sep" aria-hidden="true">·</span>
          <span className="tc-brand-tag">Terre &amp; Ciel</span>
        </div>
        <OracleSoundButton soundEnabled={soundEnabled} ambientPlaying={ambientPlaying} onToggle={toggleSound} />
      </header>

      <div className="tc-top-ad-wrap">
        <OracleAdSlot slotKey="topLeaderboard" variant="leaderboard" />
      </div>

      <main className="oh-main">
        <section className="tc-hero">
          <p className="tc-kicker">
            {DECK_SIZE} cartes · Ce soir, {moon.label} <span aria-hidden="true">{moon.symbol}</span>
          </p>
          <h1 className="tc-title">
            Les Cartes <span>de</span> Marc
          </h1>
          <p className="tc-subtitle">Quelle question vous amène ? Choisissez votre tirage.</p>
          <p className="oh-dedication">En hommage à Marc, mon grand-père, qui savait lire les cartes… et les gens.</p>
        </section>

        <ul className="oh-tiles">
          {tiles(native).map((t) => (
            <li key={t.title}>
              <Link to={t.to} className="oh-tile">
                {t.badge && <span className="oh-badge">{t.badge}</span>}
                <TileArt kind={t.art} />
                <div className="oh-tile-body">
                  <span className="oh-kicker">{t.kicker}</span>
                  <h2>{t.title}</h2>
                  <p>{t.text}</p>
                  <span className="oh-cta">{t.cta} →</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        <div className="oh-links">
          <Link to="/oracle/journal" className="oc-ghost-btn">
            ☾ Mon journal de lectures
          </Link>
          {privacyButton && (
            <button type="button" className="oc-ghost-btn" onClick={() => showAdPrivacyOptions().catch(() => {})}>
              Confidentialité des pubs
            </button>
          )}
        </div>

        <p className="oh-note">100 % anonyme · nous ne conservons rien · tirages à but de divertissement</p>
        <OracleContact prefix="Une question ? Écrivez-nous :" />
        <Link to="/oracle/confidentialite" className="oh-legal">
          Politique de confidentialité
        </Link>

        <div className="tc-bottom-ad-wrap">
          <OracleAdSlot slotKey="bottomMultiplex" variant="multiplex" />
        </div>
      </main>
    </div>
  )
}
