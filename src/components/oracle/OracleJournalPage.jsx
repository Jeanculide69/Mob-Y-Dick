import { oracleLocale, useOracleLang } from './oracleI18n'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import CelestialCanvas from './CelestialCanvas'
import OracleContact from './OracleContact'
import OracleSoundButton from './OracleSoundButton'
import { OracleCardFace } from './OracleCardArt'
import { clearJournal, readJournal, removeFromJournal } from './oraclePlatform'
import { useOracleHead } from './useOracleHead'
import { useOracleSound } from './useOracleSound'
import { getCardByNumber } from '../../../supabase/functions/_shared/oracle/oracleDeck.js'
import './TerreEtCiel.css'
import './OracleCroix.css'
import './OracleHub.css'

function fmt(ts) {
  try {
    return new Date(ts).toLocaleDateString(oracleLocale(), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export default function OracleJournalPage() {
  useOracleLang()
  useOracleHead('Mon journal — Les Cartes de Marc')
  const { soundEnabled, ambientPlaying, toggleSound } = useOracleSound()
  const [entries, setEntries] = useState(() => readJournal())
  const [open, setOpen] = useState(null)

  const remove = (id) => {
    removeFromJournal(id)
    setEntries(readJournal())
  }

  const clearAll = () => {
    clearJournal()
    setEntries([])
  }

  return (
    <div className="tc-root tc-mood-neutral oc-root">
      <div className="tc-backdrop" aria-hidden="true" />
      <div className="tc-horizon-glow" aria-hidden="true" />
      <div className="tc-grain" aria-hidden="true" />
      <CelestialCanvas mood="neutral" />

      <header className="tc-header">
        <Link to="/oracle" className="tc-brand oc-brand-link">
          <span className="tc-brand-sigil" aria-hidden="true">☀</span>
          <span className="tc-brand-name">TERRE &amp; CIEL</span>
          <span className="tc-brand-sep" aria-hidden="true">·</span>
          <span className="tc-brand-tag">L’Oracle</span>
        </Link>
        <OracleSoundButton soundEnabled={soundEnabled} ambientPlaying={ambientPlaying} onToggle={toggleSound} />
      </header>

      <main className="oh-main oj-main">
        <section className="tc-hero">
          <p className="tc-kicker">Gardé sur cet appareil uniquement</p>
          <h1 className="tc-title">
            Mon <span>journal</span>
          </h1>
          <p className="tc-subtitle">
            {entries.length
              ? 'Relisez vos lectures et voyez ce que la vie en a fait.'
              : 'Vos lectures de Marc s’afficheront ici.'}
          </p>
        </section>

        {entries.length === 0 && (
          <div className="od-next">
            <Link to="/oracle/croix" className="tc-cta-btn">
              ✦ Consulter Marc
            </Link>
          </div>
        )}

        <ul className="oj-list">
          {entries.map((e) => {
            const r = e.reading
            const isOpen = open === e.id
            return (
              <li key={e.id} className="oc-reading oj-entry">
                <button type="button" className="oj-head" onClick={() => setOpen(isOpen ? null : e.id)} aria-expanded={isOpen}>
                  <span className="oj-date">{fmt(e.at)}</span>
                  <span className="oj-question">{r.question ? `« ${r.question} »` : 'Question gardée secrète'}</span>
                  {r.answer && <span className={`oc-tendency oc-tendency-${r.answer.tone}`}>{r.answer.label}</span>}
                </button>
                {isOpen && (
                  <div className="oj-body">
                    {r.answer && <p className="oc-para oc-insight">{r.answer.text}</p>}
                    {r.piles.map((p) => (
                      <section key={p.key} className="oc-irma-pile">
                        <div className="oc-irma-pile-head">
                          <h3 className="oc-pos-title">
                            <span aria-hidden="true">{p.icon}</span> {p.label}
                          </h3>
                          <em className={`oc-tendency oc-tendency-${p.tendency.tone}`}>
                            {p.tendency.icon} {p.tendency.label}
                          </em>
                        </div>
                        <div className="oc-irma-thumbs">
                          {p.cards.map((c) => (
                            <div key={c.n} className={`oc-pos-thumb ${c.r ? 'is-reversed' : ''}`}>
                              <OracleCardFace card={getCardByNumber(c.n)} />
                            </div>
                          ))}
                        </div>
                        {p.paragraphs.map((t, j) => (
                          <p key={j} className="oc-para">{t}</p>
                        ))}
                      </section>
                    ))}
                    <div className="oc-meta">
                      <h4>✦ Le conseil de Marc</h4>
                      <p>{r.advice}</p>
                    </div>
                    <button type="button" className="oc-link-btn oj-remove" onClick={() => remove(e.id)}>
                      Supprimer cette lecture
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        {entries.length > 0 && (
          <button type="button" className="oc-link-btn oj-clear" onClick={clearAll}>
            Effacer tout le journal
          </button>
        )}

        <footer className="tc-footer">
          <OracleContact prefix="Une question ? Écrivez-nous :" />
        </footer>
      </main>
    </div>
  )
}
