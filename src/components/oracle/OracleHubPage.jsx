import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import CelestialCanvas from './CelestialCanvas'
import OracleAdSlot from './OracleAdSlot'
import OracleContact from './OracleContact'
import OracleSoundButton from './OracleSoundButton'
import { useOracleSound } from './useOracleSound'
import { CardOuiArt } from './CardArtwork'
import { OracleCardBack, OracleCardFace } from './OracleCardArt'
import { DECK_SIZE, getCardByNumber } from '../../../supabase/functions/_shared/oracle/oracleDeck.js'
import './TerreEtCiel.css'
import './OracleCroix.css'
import './OracleHub.css'

const TILES = [
  {
    to: '/oracle/oui-medite',
    kicker: '1 carte · Gratuit',
    title: 'Oui ou Médite',
    text: 'Une question fermée, une seule carte, une réponse immédiate : le Ciel dit oui, la Terre invite à méditer.',
    cta: 'Tirer ma carte',
    art: 'oui',
  },
  {
    to: '/oracle/croix',
    kicker: '15 cartes · Lecture complète 0,99 €',
    title: 'La Croix des 5 Tas',
    text: 'Amour, Famille, Projets, Argent et Vous : vous choisissez quinze cartes, et Séléné répond vraiment à votre question.',
    cta: 'Consulter Séléné',
    art: 'croix',
    badge: 'Séléné',
  },
  {
    kicker: 'Bientôt',
    title: 'La Carte du Jour',
    text: 'Chaque matin, une carte de l’Oracle et son message pour la journée.',
    art: 'jour',
    soon: true,
  },
]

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
    <div className="oh-art oh-art-single oh-art-soon">
      <OracleCardBack />
    </div>
  )
}

export default function OracleHubPage() {
  const { soundEnabled, ambientPlaying, toggleSound } = useOracleSound()

  useEffect(() => {
    const prevTitle = document.title
    document.title = 'L’Oracle de Séléné — Choisissez votre tirage'
    const fontId = 'tc-oracle-fonts'
    if (!document.getElementById(fontId)) {
      const link = document.createElement('link')
      link.id = fontId
      link.rel = 'stylesheet'
      link.href =
        'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&display=swap'
      document.head.appendChild(link)
    }
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow, noarchive'
    document.head.appendChild(robots)
    return () => {
      document.title = prevTitle
      robots.remove()
    }
  }, [])

  return (
    <div className="tc-root tc-mood-neutral oc-root">
      <div className="tc-backdrop" aria-hidden="true" />
      <div className="tc-horizon-glow" aria-hidden="true" />
      <div className="tc-grain" aria-hidden="true" />
      <CelestialCanvas mood="neutral" />

      <header className="tc-header">
        <div className="tc-brand">
          <span className="tc-brand-sigil" aria-hidden="true">☀</span>
          <span className="tc-brand-name">TERRE &amp; CIEL</span>
          <span className="tc-brand-sep" aria-hidden="true">·</span>
          <span className="tc-brand-tag">L’Oracle</span>
        </div>
        <OracleSoundButton soundEnabled={soundEnabled} ambientPlaying={ambientPlaying} onToggle={toggleSound} />
      </header>

      <div className="tc-top-ad-wrap">
        <OracleAdSlot slotKey="topLeaderboard" variant="leaderboard" />
      </div>

      <main className="oh-main">
        <section className="tc-hero">
          <p className="tc-kicker">{DECK_SIZE} cartes · Ciel &amp; Terre</p>
          <h1 className="tc-title">
            L’Oracle <span>de</span> Séléné
          </h1>
          <p className="tc-subtitle">Quelle question vous amène ? Choisissez votre tirage.</p>
        </section>

        <ul className="oh-tiles">
          {TILES.map((t) => {
            const body = (
              <>
                {t.badge && <span className="oh-badge">{t.badge}</span>}
                <TileArt kind={t.art} />
                <div className="oh-tile-body">
                  <span className="oh-kicker">{t.kicker}</span>
                  <h2>{t.title}</h2>
                  <p>{t.text}</p>
                  {t.cta && <span className="oh-cta">{t.cta} →</span>}
                </div>
              </>
            )
            return (
              <li key={t.title}>
                {t.soon ? (
                  <div className="oh-tile is-soon" aria-disabled="true">
                    {body}
                  </div>
                ) : (
                  <Link to={t.to} className="oh-tile">
                    {body}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>

        <p className="oh-note">100 % anonyme · nous ne conservons rien · tirages à but de divertissement</p>
        <OracleContact prefix="Une question ? Écrivez-nous :" />

        <div className="tc-bottom-ad-wrap">
          <OracleAdSlot slotKey="bottomMultiplex" variant="multiplex" />
        </div>
      </main>
    </div>
  )
}
