import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CelestialCanvas from './CelestialCanvas'
import OracleAdSlot from './OracleAdSlot'
import { OracleCardBack, OracleCardFace } from './OracleCardArt'
import { DECK_SIZE, ORACLE_DECK, getCardByNumber } from './oracleDeck'
import { playMediteReveal, playOuiReveal, playShuffleChime } from './oracleAudio'
import {
  CROSS_POSITIONS,
  THEMES,
  computeSynthesisNumber,
  cryptoSeed,
  detectTheme,
  drawOrientation,
  getMoonPhase,
  readCross,
  readingToPlainText,
  shuffleDeck,
} from './voyanteEngine'
import { getNanoAvailability, streamDeepReading } from './voyanteNano'
import './TerreEtCiel.css'
import './OracleCroix.css'

const PICK_COUNT = 4
const FLIP_STEP_MS = 650

function useOracleHead(title) {
  useEffect(() => {
    const prevTitle = document.title
    document.title = title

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
  }, [title])
}

export default function OracleCroixPage() {
  useOracleHead('Oracle Terre & Ciel — Tirage en croix')

  const [phase, setPhase] = useState('question') // question | shuffling | pick | reveal | reading
  const [question, setQuestion] = useState('')
  const [themeOverride, setThemeOverride] = useState(null)
  const [deckOrder, setDeckOrder] = useState(() => ORACLE_DECK.map((c) => c.n))
  const [picked, setPicked] = useState([]) // [{ n, reversed }], ordre = positions
  const [revealed, setRevealed] = useState(0) // nombre de cartes retournées (0..5)
  const [reading, setReading] = useState(null)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [mobileAdVisible, setMobileAdVisible] = useState(true)
  const [copied, setCopied] = useState(false)
  const [showDeck, setShowDeck] = useState(false)

  const [nanoStatus, setNanoStatus] = useState('unavailable')
  const [nanoState, setNanoState] = useState({ running: false, text: '', progress: null, error: '' })

  const timers = useRef([])
  const abortRef = useRef(null)
  const crossRef = useRef(null)
  const readingRef = useRef(null)

  const detectedTheme = useMemo(() => detectTheme(question), [question])
  const theme = themeOverride || detectedTheme
  const moon = useMemo(() => getMoonPhase(), [])

  useEffect(() => {
    let alive = true
    getNanoAvailability().then((s) => alive && setNanoStatus(s))
    return () => {
      alive = false
      timers.current.forEach(clearTimeout)
      abortRef.current?.abort()
    }
  }, [])

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))

  const handleShuffle = () => {
    if (soundEnabled) playShuffleChime()
    setPhase('shuffling')
    setPicked([])
    setRevealed(0)
    setReading(null)
    setDeckOrder(shuffleDeck(ORACLE_DECK.map((c) => c.n)))
    later(() => setPhase('pick'), 1300)
  }

  const startReveal = useCallback(
    (picks) => {
      setPhase('reveal')
      const seed = cryptoSeed()
      later(() => crossRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80)

      for (let i = 1; i <= 5; i++) {
        later(() => {
          setRevealed(i)
          if (soundEnabled && i < 5) playShuffleChime()
        }, 500 + i * FLIP_STEP_MS)
      }

      later(() => {
        const r = readCross({ question, theme, picks, seed })
        setReading(r)
        setPhase('reading')
        if (soundEnabled) {
          if (r.verdict.tone === 'delicat') playMediteReveal()
          else playOuiReveal()
        }
        later(() => readingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350)
      }, 500 + 6 * FLIP_STEP_MS)
    },
    [question, theme, soundEnabled]
  )

  const handlePick = (n) => {
    if (phase !== 'pick' || picked.some((p) => p.n === n) || picked.length >= PICK_COUNT) return
    const next = [...picked, { n, reversed: drawOrientation(getCardByNumber(n)) }]
    setPicked(next)
    if (next.length === PICK_COUNT) later(() => startReveal(next), 450)
  }

  const handleRestart = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    abortRef.current?.abort()
    setNanoState({ running: false, text: '', progress: null, error: '' })
    setPhase('question')
    setPicked([])
    setRevealed(0)
    setReading(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCopy = async () => {
    if (!reading) return
    try {
      await navigator.clipboard.writeText(readingToPlainText(reading, question))
      setCopied(true)
      later(() => setCopied(false), 2000)
    } catch {
      // presse-papiers refusé : rien à faire
    }
  }

  const handleDeepReading = async () => {
    if (!reading || nanoState.running) return
    const controller = new AbortController()
    abortRef.current = controller
    setNanoState({ running: true, text: '', progress: null, error: '' })
    try {
      await streamDeepReading(
        readingToPlainText(reading, question),
        (text) => setNanoState((s) => ({ ...s, text })),
        (progress) => setNanoState((s) => ({ ...s, progress })),
        controller.signal
      )
      setNanoState((s) => ({ ...s, running: false, progress: null }))
      setNanoStatus('available')
    } catch (err) {
      if (controller.signal.aborted) return
      setNanoState((s) => ({
        ...s,
        running: false,
        progress: null,
        error: 'L’IA embarquée n’a pas pu répondre sur cet appareil. Votre lecture ci-dessus reste complète.',
      }))
      console.warn('[Oracle] IA embarquée :', err)
    }
  }

  const synthesisNumber =
    picked.length === PICK_COUNT ? computeSynthesisNumber(picked.map((p) => p.n)) : null
  const crossCards = {
    pour: picked[0],
    contre: picked[1],
    evolution: picked[2],
    issue: picked[3],
    synthese: synthesisNumber
      ? picked.find((p) => p.n === synthesisNumber) || { n: synthesisNumber, reversed: false }
      : null,
  }

  const mood =
    phase === 'shuffling'
      ? 'shuffling'
      : reading
        ? reading.verdict.tone === 'delicat'
          ? 'medite'
          : reading.verdict.tone === 'nuance'
            ? 'neutral'
            : 'oui'
        : 'neutral'

  const subtitle = {
    question: 'Posez votre question — ou gardez-la secrète — puis mélangez le jeu.',
    shuffling: `Les ${DECK_SIZE} cartes se mêlent entre la terre et les étoiles…`,
    pick: `Laissez votre main choisir. Carte ${Math.min(picked.length + 1, PICK_COUNT)} sur ${PICK_COUNT} : ${
      CROSS_POSITIONS[Math.min(picked.length, PICK_COUNT - 1)].label.toLowerCase()
    }.`,
    reveal: 'La croix s’ouvre…',
    reading: 'Voici ce que les cartes ont à vous dire.',
  }[phase]

  const showNano = nanoStatus !== 'unavailable'

  return (
    <div className={`tc-root tc-mood-${mood} oc-root`}>
      <div className="tc-backdrop" aria-hidden="true" />
      <div className="tc-horizon-glow" aria-hidden="true" />
      <div className="tc-grain" aria-hidden="true" />
      <CelestialCanvas mood={mood} />

      <header className="tc-header">
        <Link to="/terre-et-ciel" className="tc-brand oc-brand-link">
          <span className="tc-brand-sigil" aria-hidden="true">☀</span>
          <span className="tc-brand-name">TERRE &amp; CIEL</span>
          <span className="tc-brand-sep" aria-hidden="true">·</span>
          <span className="tc-brand-tag">L’Oracle</span>
        </Link>
        <button
          type="button"
          className="tc-sound-btn"
          onClick={() => setSoundEnabled((v) => !v)}
          aria-pressed={soundEnabled}
        >
          <span aria-hidden="true">{soundEnabled ? '♪' : '✕'}</span>
          <span>{soundEnabled ? 'Son actif' : 'Muet'}</span>
        </button>
      </header>

      <div className="tc-top-ad-wrap">
        <OracleAdSlot slotKey="topLeaderboard" variant="leaderboard" />
      </div>

      <div className="tc-stage-grid">
        <div className="tc-side-col tc-side-left">
          <div className="tc-sticky-rail">
            <OracleAdSlot slotKey="leftSkyscraper" variant="skyscraper" />
          </div>
        </div>

        <main className="tc-main oc-main">
          <section className="tc-hero">
            <p className="tc-kicker">
              Tirage en croix · {DECK_SIZE} cartes · <span title={moon.label}>{moon.symbol}</span>
            </p>
            <h1 className="tc-title">
              L’Oracle <span>de</span> Séléné
            </h1>
            <p className="tc-subtitle">{subtitle}</p>
          </section>

          {/* ── 1. La question ── */}
          {(phase === 'question' || phase === 'shuffling') && (
            <section className="oc-question-card" aria-label="Votre question">
              <label htmlFor="oc-question" className="oc-label">
                Votre question <span>(facultatif)</span>
              </label>
              <textarea
                id="oc-question"
                className="oc-textarea"
                rows={2}
                maxLength={240}
                placeholder="Ex. : Va-t-il revenir vers moi ? · Vais-je obtenir ce poste ?"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                disabled={phase === 'shuffling'}
              />

              <div className="oc-theme-row" role="radiogroup" aria-label="Domaine du tirage">
                {Object.entries(THEMES).map(([key, t]) => (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={theme === key}
                    className={`oc-theme-chip ${theme === key ? 'is-active' : ''}`}
                    onClick={() => setThemeOverride(themeOverride === key ? null : key)}
                    disabled={phase === 'shuffling'}
                  >
                    <span aria-hidden="true">{t.icon}</span> {t.label}
                  </button>
                ))}
              </div>
              {!themeOverride && question.trim() && detectedTheme !== 'general' && (
                <p className="oc-hint">Séléné a senti que votre question touche à : {THEMES[detectedTheme].label.toLowerCase()}.</p>
              )}

              <div className="oc-actions">
                {phase === 'question' ? (
                  <button type="button" className="tc-cta-btn" onClick={handleShuffle}>
                    <span className="tc-cta-star" aria-hidden="true">✦</span>
                    Mélanger le jeu
                    <span className="tc-cta-star" aria-hidden="true">✦</span>
                  </button>
                ) : (
                  <div className="tc-shuffling-pill">
                    <span className="tc-spinner" aria-hidden="true" />
                    <span>Mélange en cours…</span>
                  </div>
                )}
                <p className="tc-random-note">Mélange cryptographique · lecture calculée sur votre appareil · rien n’est envoyé</p>
              </div>

              <div className={`oc-shuffle-stack ${phase === 'shuffling' ? 'is-shuffling' : ''}`} aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="oc-shuffle-card" style={{ '--i': i }}>
                    <OracleCardBack />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── 2. Choix des cartes ── */}
          {phase === 'pick' && (
            <section className="oc-pick" aria-label="Choisissez vos cartes">
              <div className="oc-pick-progress" aria-live="polite">
                {CROSS_POSITIONS.slice(0, PICK_COUNT).map((p, i) => (
                  <span key={p.key} className={`oc-progress-dot ${i < picked.length ? 'is-done' : ''} ${i === picked.length ? 'is-current' : ''}`}>
                    {p.short}
                  </span>
                ))}
              </div>
              <div className="oc-fan">
                {deckOrder.map((n, i) => {
                  const isPicked = picked.some((p) => p.n === n)
                  const angle = (i / (deckOrder.length - 1) - 0.5) * 90
                  return (
                    <button
                      key={n}
                      type="button"
                      className={`oc-fan-card ${isPicked ? 'is-picked' : ''}`}
                      style={{ '--a': `${angle}deg`, '--i': i }}
                      onClick={() => handlePick(n)}
                      disabled={isPicked || picked.length >= PICK_COUNT}
                      aria-label={`Carte face cachée ${i + 1}`}
                    >
                      <OracleCardBack />
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {/* ── 3. La croix ── */}
          {(phase === 'reveal' || phase === 'reading') && (
            <section className="oc-cross" ref={crossRef} aria-label="Tirage en croix">
              {CROSS_POSITIONS.map((pos, idx) => {
                const pick = crossCards[pos.key]
                const card = pick ? getCardByNumber(pick.n) : null
                const isUp = revealed > idx
                return (
                  <div key={pos.key} className={`oc-slot oc-slot-${pos.slot}`}>
                    <div className={`oc-flip ${isUp ? 'is-up' : ''}`}>
                      <div className="oc-flip-inner">
                        <div className="oc-flip-face oc-flip-back">
                          <OracleCardBack />
                        </div>
                        <div className={`oc-flip-face oc-flip-front ${pick?.reversed ? 'is-reversed' : ''}`}>
                          {card && <OracleCardFace card={card} />}
                        </div>
                      </div>
                    </div>
                    <span className="oc-slot-label">
                      <strong>{pos.short}</strong>
                      {isUp && card ? (
                        <em>
                          {card.name}
                          {pick.reversed ? ' ↻' : ''}
                        </em>
                      ) : null}
                    </span>
                  </div>
                )
              })}
            </section>
          )}

          {phase === 'reading' && (
            <div className="tc-inline-ad-wrap">
              <OracleAdSlot slotKey="postDrawBanner" variant="inline" />
            </div>
          )}

          {/* ── 4. La lecture de la voyante ── */}
          {phase === 'reading' && reading && (
            <article className="oc-reading" ref={readingRef} aria-live="polite">
              <header className="oc-reading-head">
                <span className="oc-reading-kicker">La lecture de Séléné · {reading.themeLabel}</span>
                <div className={`oc-verdict oc-verdict-${reading.verdict.tone}`}>
                  <span className="oc-verdict-label">{reading.verdict.label}</span>
                  <span className="oc-verdict-text">{reading.verdict.text}</span>
                </div>
              </header>

              {question.trim() && <p className="oc-question-quote">« {question.trim()} »</p>}

              <p className="oc-para oc-step" style={{ '--d': 0 }}>{reading.opening}</p>

              {reading.positions.map((p, i) => (
                <div key={p.key} className="oc-pos oc-step" style={{ '--d': i + 1 }}>
                  <div className={`oc-pos-thumb ${p.card.reversed ? 'is-reversed' : ''}`}>
                    <OracleCardFace card={p.card} />
                  </div>
                  <div>
                    <h3 className="oc-pos-title">
                      {p.label} <span>· {p.card.name}</span>
                    </h3>
                    <p className="oc-para">{p.text}</p>
                  </div>
                </div>
              ))}

              <div className="oc-pos oc-pos-center oc-step" style={{ '--d': 5 }}>
                <div className="oc-pos-thumb">
                  <OracleCardFace card={reading.synthesis.card} />
                </div>
                <div>
                  <h3 className="oc-pos-title">
                    Le cœur de la question <span>· {reading.synthesis.card.name}</span>
                  </h3>
                  <p className="oc-para">{reading.synthesis.text}</p>
                </div>
              </div>

              <div className="oc-step" style={{ '--d': 6 }}>
                {reading.interactions.map((t) => (
                  <p key={t} className="oc-para oc-insight">{t}</p>
                ))}
                <p className="oc-para">{reading.balance}</p>
              </div>

              <div className="oc-meta-grid oc-step" style={{ '--d': 7 }}>
                <div className="oc-meta">
                  <h4>
                    <span aria-hidden="true">{reading.moon.symbol}</span> Le temps des cartes
                  </h4>
                  <p>{reading.timing}</p>
                </div>
                <div className="oc-meta">
                  <h4>
                    <span aria-hidden="true">✦</span> Le conseil de Séléné
                  </h4>
                  <p>{reading.advice}</p>
                </div>
              </div>

              <p className="oc-closing oc-step" style={{ '--d': 8 }}>{reading.closing}</p>

              {/* Lecture approfondie par IA embarquée (Chrome ordinateur) */}
              {showNano && (
                <div className="oc-nano oc-step" style={{ '--d': 9 }}>
                  {!nanoState.text && !nanoState.running && (
                    <>
                      <button type="button" className="oc-ghost-btn" onClick={handleDeepReading}>
                        ✧ Lecture approfondie par l’IA de Séléné
                      </button>
                      <p className="oc-nano-note">
                        IA embarquée dans votre navigateur · gratuite · rien ne quitte votre appareil
                        {nanoStatus !== 'available' && ' · premier lancement : téléchargement du modèle'}
                      </p>
                    </>
                  )}
                  {nanoState.running && !nanoState.text && (
                    <div className="tc-shuffling-pill">
                      <span className="tc-spinner" aria-hidden="true" />
                      <span>
                        {nanoState.progress != null && nanoState.progress < 1
                          ? `Séléné s’installe… ${Math.round(nanoState.progress * 100)} %`
                          : 'Séléné se concentre…'}
                      </span>
                    </div>
                  )}
                  {nanoState.text && (
                    <div className="oc-nano-text">
                      <h3 className="oc-pos-title">Séléné approfondit</h3>
                      {nanoState.text.split(/\n+/).map((para, i) => (
                        <p key={i} className="oc-para">{para}</p>
                      ))}
                      {nanoState.running && <span className="oc-caret" aria-hidden="true" />}
                    </div>
                  )}
                  {nanoState.error && <p className="oc-nano-note">{nanoState.error}</p>}
                </div>
              )}

              <div className="oc-reading-actions">
                <button type="button" className="tc-cta-btn" onClick={handleRestart}>
                  Nouveau tirage
                </button>
                <button type="button" className="oc-ghost-btn" onClick={handleCopy}>
                  {copied ? 'Lecture copiée ✓' : 'Copier ma lecture'}
                </button>
              </div>
            </article>
          )}

          {phase === 'reading' && (
            <section className="tc-dual-ads" aria-label="Espaces partenaires">
              <OracleAdSlot slotKey="midRectLeft" variant="rectangle" />
              <OracleAdSlot slotKey="midRectRight" variant="rectangle" />
            </section>
          )}

          {/* ── Grimoire : comprendre le tirage (contenu éditorial) ── */}
          <section className="tc-grimoire oc-grimoire">
            <div className="tc-section-head">
              <span className="tc-section-ornament" aria-hidden="true">✧</span>
              <h2>Le tirage en croix</h2>
              <p>Quatre cartes choisies par votre main, une cinquième révélée par le calcul.</p>
            </div>
            <ol className="oc-legend">
              <li><strong>À gauche — ce qui vous porte :</strong> vos atouts, les forces favorables.</li>
              <li><strong>À droite — ce qui vous freine :</strong> l’obstacle, intérieur ou extérieur.</li>
              <li><strong>En haut — ce qui se prépare :</strong> l’évolution des semaines à venir.</li>
              <li><strong>En bas — l’issue :</strong> la direction vers laquelle tout converge.</li>
              <li><strong>Au centre — le cœur :</strong> la somme des quatre cartes, ramenée au jeu, révèle la clé.</li>
            </ol>
            <p className="oc-legend-note">
              L’Oracle Terre &amp; Ciel compte {DECK_SIZE} cartes : des cartes du Ciel (l’esprit, le mouvement,
              l’imprévu), des cartes de la Terre (le concret, la durée, le cœur des choses), quatre cartes de
              saison qui datent les événements et huit personnages. Certaines cartes changent de sens
              lorsqu’elles sortent à l’envers (↻).{' '}
              <Link to="/terre-et-ciel">Besoin d’une réponse simple ? Tirez la carte Oui ou Médite.</Link>
            </p>

            <div className="oc-deck-toggle">
              <button type="button" className="oc-ghost-btn" onClick={() => setShowDeck((v) => !v)} aria-expanded={showDeck}>
                {showDeck ? 'Masquer le jeu' : `Voir les ${DECK_SIZE} cartes et leur sens`}
              </button>
            </div>
            {showDeck && (
              <ul className="oc-deck-grid">
                {ORACLE_DECK.map((c) => (
                  <li key={c.n} className="oc-deck-item">
                    <div className="oc-deck-thumb">
                      <OracleCardFace card={c} />
                    </div>
                    <strong>{c.name}</strong>
                    <span>{c.keywords.filter((k) => k !== 'personnage').join(' · ')}</span>
                    {c.rev && <em>↻ à l’envers : {c.rev.general.replace(/^Renversée?, /, '')}</em>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="tc-bottom-ad-wrap">
            <OracleAdSlot slotKey="bottomMultiplex" variant="multiplex" />
          </div>

          <footer className="tc-footer">
            <p>Oracle Terre &amp; Ciel — tirage à but ludique et introspectif. Les cartes ne remplacent pas l’avis d’un professionnel.</p>
          </footer>
        </main>

        <div className="tc-side-col tc-side-right">
          <div className="tc-sticky-rail">
            <OracleAdSlot slotKey="rightSkyscraper" variant="skyscraper" />
          </div>
        </div>
      </div>

      {mobileAdVisible && (
        <div className="tc-mobile-sticky-ad" role="complementary" aria-label="Bannière mobile">
          <button type="button" className="tc-mobile-ad-close" onClick={() => setMobileAdVisible(false)} aria-label="Fermer la bannière publicitaire">
            ×
          </button>
          <OracleAdSlot slotKey="mobileSticky" variant="mobile-anchor" compact />
        </div>
      )}
    </div>
  )
}
