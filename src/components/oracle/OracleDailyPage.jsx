import { oracleLocale, useOracleLang } from './oracleI18n'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import CelestialCanvas from './CelestialCanvas'
import OracleContact from './OracleContact'
import OracleSoundButton from './OracleSoundButton'
import { OracleCardBack, OracleCardFace } from './OracleCardArt'
import { playOuiReveal } from './oracleAudio'
import { deviceSeed, isNativeApp } from './oraclePlatform'
import { getDailyReminder, setDailyReminder } from './oracleNative'
import { useOracleHead } from './useOracleHead'
import { useOracleSound } from './useOracleSound'
import { dailyCard } from '../../../supabase/functions/_shared/oracle/dailyCard.js'
import './TerreEtCiel.css'
import './OracleCroix.css'
import './OracleHub.css'

const SEEN_KEY = 'oracle-daily-seen'

export default function OracleDailyPage() {
  useOracleHead('Votre carte du jour — Les Cartes de Marc')
  const { soundEnabled, ambientPlaying, toggleSound } = useOracleSound()
  const today = useMemo(() => dailyCard(deviceSeed()), [])
  const [revealed, setRevealed] = useState(() => {
    try {
      return localStorage.getItem(SEEN_KEY) === today.day
    } catch {
      return false
    }
  })
  const [reminder, setReminder] = useState(false)
  const native = isNativeApp()

  useEffect(() => {
    if (!native) return
    getDailyReminder().then(setReminder).catch(() => {})
  }, [native])

  const reveal = () => {
    if (revealed) return
    setRevealed(true)
    if (soundEnabled) playOuiReveal()
    try {
      localStorage.setItem(SEEN_KEY, today.day)
    } catch {
      /* stockage indisponible */
    }
  }

  const toggleReminder = async () => {
    const next = await setDailyReminder(!reminder).catch(() => false)
    setReminder(next)
  }

  const { card } = today
  useOracleLang()
  const dateLabel = new Date().toLocaleDateString(oracleLocale(), { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className={`tc-root tc-mood-${revealed ? 'oui' : 'neutral'} oc-root`}>
      <div className="tc-backdrop" aria-hidden="true" />
      <div className="tc-horizon-glow" aria-hidden="true" />
      <div className="tc-grain" aria-hidden="true" />
      <CelestialCanvas mood={revealed ? 'oui' : 'neutral'} />

      <header className="tc-header">
        <Link to="/oracle" className="tc-brand oc-brand-link">
          <span className="tc-brand-sigil" aria-hidden="true">☀</span>
          <span className="tc-brand-name">TERRE &amp; CIEL</span>
          <span className="tc-brand-sep" aria-hidden="true">·</span>
          <span className="tc-brand-tag">L’Oracle</span>
        </Link>
        <OracleSoundButton soundEnabled={soundEnabled} ambientPlaying={ambientPlaying} onToggle={toggleSound} />
      </header>

      <main className="oh-main od-main">
        <section className="tc-hero">
          <p className="tc-kicker">
            {dateLabel} · <span title={today.moon.label}>{today.moon.symbol}</span>
          </p>
          <h1 className="tc-title">
            Carte <span>du</span> jour
          </h1>
          <p className="tc-subtitle">
            {revealed ? `${today.opener}…` : 'Une carte rien que pour vous, chaque jour. Touchez-la pour la retourner.'}
          </p>
        </section>

        <button type="button" className="od-card" onClick={reveal} aria-label={revealed ? card.name : 'Retourner ma carte du jour'}>
          <div className={`oc-flip ${revealed ? 'is-up' : ''}`}>
            <div className="oc-flip-inner">
              <div className="oc-flip-face oc-flip-back">
                <OracleCardBack />
              </div>
              <div className={`oc-flip-face oc-flip-front ${card.reversed ? 'is-reversed' : ''}`}>
                <OracleCardFace card={card} />
              </div>
            </div>
          </div>
        </button>

        {revealed && (
          <article className="oc-reading od-message oc-step">
            <h2 className="od-name">
              {card.name}
              {card.reversed ? ' ↻' : ''}
            </h2>
            {!card.person && !card.season && <p className="od-keywords">{card.keywords.join(' · ')}</p>}
            <p className="oc-para">{today.message}</p>
            <div className="oc-meta">
              <h4>
                <span aria-hidden="true">✦</span> Le conseil de Marc
              </h4>
              <p>{today.advice}</p>
            </div>
            <p className="oc-pay-note">
              Sous {today.moon.label}. Une nouvelle carte vous attendra demain.
            </p>
          </article>
        )}

        {native && (
          <div className="od-reminder">
            <button type="button" className={`oc-ghost-btn ${reminder ? 'is-on' : ''}`} onClick={toggleReminder}>
              {reminder ? '🔔 Rappel chaque matin à 9 h : activé' : '🔔 Me rappeler ma carte chaque matin'}
            </button>
          </div>
        )}

        <div className="od-next">
          <Link to="/oracle/croix" className="tc-cta-btn">
            ✦ Poser une vraie question à Marc
          </Link>
        </div>

        <footer className="tc-footer">
          <OracleContact prefix="Une question ? Écrivez-nous :" />
        </footer>
      </main>
    </div>
  )
}
