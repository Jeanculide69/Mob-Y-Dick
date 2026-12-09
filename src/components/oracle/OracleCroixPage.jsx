import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CelestialCanvas from './CelestialCanvas'
import OracleAdSlot from './OracleAdSlot'
import OracleContact from './OracleContact'
import OraclePaywall from './OraclePaywall'
import { OracleCardBack, OracleCardFace } from './OracleCardArt'
import {
  CARDS_PER_PILE,
  PICK_ORDER,
  TOTAL_CARDS,
  callOracle,
  clearPendingPayment,
  drawFromPicks,
  pickCard,
  pileForPick,
  readPendingPayment,
  shuffledDeck,
} from './oracleClient'
import OracleSoundButton from './OracleSoundButton'
import { playMediteReveal, playOuiReveal, playShuffleChime } from './oracleAudio'
import { useOracleSound } from './useOracleSound'
import { DECK_SIZE, ORACLE_DECK, getCardByNumber } from '../../../supabase/functions/_shared/oracle/oracleDeck.js'
import {
  PILES,
  getMoonPhase,
  pileCards,
  pileTendency,
} from '../../../supabase/functions/_shared/oracle/oracleDraw.js'
import './TerreEtCiel.css'
import './OracleCroix.css'

const FLIP_STEP_MS = 260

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

/** Petite carte d'un tas (dos ou face, éventuellement à l'envers). */
function PileCard({ pick, up, delay, flipDelay }) {
  const card = getCardByNumber(pick.n)
  return (
    <div className="oc-pile-card" style={{ '--deal-delay': `${delay}ms`, '--flip-delay': `${flipDelay}ms` }}>
      <div className={`oc-flip ${up ? 'is-up' : ''}`}>
        <div className="oc-flip-inner">
          <div className="oc-flip-face oc-flip-back">
            <OracleCardBack />
          </div>
          <div className={`oc-flip-face oc-flip-front ${pick.r ? 'is-reversed' : ''}`}>
            <OracleCardFace card={card} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function OracleCroixPage() {
  useOracleHead('L’Oracle de Séléné — Croix des 5 tas')

  // question | shuffling | pick | complete | revealed | reading
  const [phase, setPhase] = useState('question')
  const [question, setQuestion] = useState('')
  const [order, setOrder] = useState(() => ORACLE_DECK.map((c) => c.n))
  const [deal, setDeal] = useState(null) // { draw } une fois les 15 cartes choisies
  const [picks, setPicks] = useState([]) // cartes choisies, dans l'ordre
  const [reading, setReading] = useState(null)
  const { soundEnabled, ambientPlaying, toggleSound } = useOracleSound()
  const [mobileAdVisible, setMobileAdVisible] = useState(true)
  const [showDeck, setShowDeck] = useState(false)
  const [recovering, setRecovering] = useState(() => Boolean(readPendingPayment()?.id))
  const [copied, setCopied] = useState(false)

  const timers = useRef([])
  const crossRef = useRef(null)
  const readingRef = useRef(null)
  const moon = useMemo(() => getMoonPhase(), [])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // Paiement effectué mais page rechargée avant la lecture : on la récupère.
  useEffect(() => {
    const pending = readPendingPayment()
    if (!pending?.id) return
    callOracle({ action: 'unlock-paid', paymentIntentId: pending.id, question: pending.question || '' })
      .then((res) => {
        clearPendingPayment()
        setQuestion(pending.question || '')
        setDeal({ draw: res.draw })
        setReading(res.reading)
        setPhase('reading')
      })
      .catch((err) => {
        if (err.code === 'payment_not_succeeded' || err.code === 'wrong_intent_kind') clearPendingPayment()
      })
      .finally(() => setRecovering(false))
  }, [])

  const handleShuffle = () => {
    if (soundEnabled) playShuffleChime()
    setReading(null)
    setDeal(null)
    setPicks([])
    setPhase('shuffling')
    setOrder(shuffledDeck())
    later(() => setPhase('pick'), 1300)
  }

  // Le consultant choisit lui-même ses 15 cartes, tas par tas
  const handlePick = (n) => {
    if (phase !== 'pick' || picks.length >= TOTAL_CARDS || picks.some((p) => p.n === n)) return
    if (soundEnabled) playShuffleChime()
    const next = [...picks, pickCard(n)]
    setPicks(next)
    if (next.length === TOTAL_CARDS) {
      setDeal({ draw: drawFromPicks(next) })
      setPhase('complete')
      later(() => crossRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250)
      later(() => setPhase('revealed'), 1100)
      later(() => soundEnabled && playOuiReveal(), 1400)
    }
  }

  const handleUnlocked = (r) => {
    setReading(r)
    setPhase('reading')
    if (soundEnabled) {
      if (r.answer?.tone === 'non') playMediteReveal()
      else playOuiReveal()
    }
    later(() => readingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200)
  }

  const handleRestart = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setPhase('question')
    setDeal(null)
    setPicks([])
    setReading(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCopy = async () => {
    if (!reading) return
    const text = [
      reading.question ? `« ${reading.question} »` : '',
      reading.intro,
      ...reading.piles.flatMap((p) => [`\n${p.icon} ${p.label} — ${p.tendency.label}`, ...p.paragraphs]),
      '',
      ...reading.synthesis,
      reading.answer ? `${reading.answer.label} — ${reading.answer.text}` : '',
      reading.timing,
      reading.advice,
      reading.closing,
    ]
      .filter(Boolean)
      .join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      later(() => setCopied(false), 2000)
    } catch {
      /* presse-papiers refusé */
    }
  }

  // Résumé gratuit : tendance de chaque tas
  const summary = useMemo(() => {
    if (!deal) return []
    return PILES.map((p) => {
      const cards = pileCards(deal.draw, p.key)
      return { ...p, cards, tendency: pileTendency(cards) }
    })
  }, [deal])

  // Tas affichés : en cours de choix (partiels) ou tirage complet
  const livePiles = deal ? deal.draw.piles : drawFromPicks(picks).piles
  const currentPile = phase === 'pick' ? pileForPick(picks.length) : null
  const currentPileInfo = PILES.find((p) => p.key === currentPile)
  const pickInPile = (picks.length % CARDS_PER_PILE) + 1

  const showCross = ['pick', 'complete', 'revealed', 'reading'].includes(phase) && (deal || phase === 'pick')
  const faceUp = phase === 'revealed' || phase === 'reading'
  const mood = phase === 'shuffling' ? 'shuffling' : reading ? (reading.answer?.tone === 'non' ? 'medite' : 'oui') : 'neutral'

  const subtitle = {
    question: 'Posez votre question — ou gardez-la secrète — puis mélangez le jeu.',
    shuffling: `Les ${DECK_SIZE} cartes se mêlent entre la terre et les étoiles…`,
    pick: currentPileInfo
      ? `Laissez votre main choisir. Tas « ${currentPileInfo.label} » : carte ${pickInPile} sur ${CARDS_PER_PILE}.`
      : '',
    complete: 'Vos quinze cartes sont posées. Séléné les retourne…',
    revealed: 'Les cinq tas sont ouverts. Voici ce qu’ils laissent déjà paraître.',
    reading: 'Séléné vous dit tout.',
  }[phase]

  return (
    <div className={`tc-root tc-mood-${mood} oc-root`}>
      <div className="tc-backdrop" aria-hidden="true" />
      <div className="tc-horizon-glow" aria-hidden="true" />
      <div className="tc-grain" aria-hidden="true" />
      <CelestialCanvas mood={mood} />

      <header className="tc-header">
        <Link to="/oracle" className="tc-brand oc-brand-link">
          <span className="tc-brand-sigil" aria-hidden="true">☀</span>
          <span className="tc-brand-name">TERRE &amp; CIEL</span>
          <span className="tc-brand-sep" aria-hidden="true">·</span>
          <span className="tc-brand-tag">L’Oracle</span>
        </Link>
        <OracleSoundButton soundEnabled={soundEnabled} ambientPlaying={ambientPlaying} onToggle={toggleSound} />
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
              Croix des 5 tas · {DECK_SIZE} cartes · <span title={moon.label}>{moon.symbol}</span>
            </p>
            <h1 className="tc-title">
              L’Oracle <span>de</span> Séléné
            </h1>
            <p className="tc-subtitle">{recovering ? 'Séléné retrouve votre lecture…' : subtitle}</p>
          </section>

          {/* ── 1. Question ── */}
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
              <div className="oc-actions">
                {phase === 'question' ? (
                  <button type="button" className="tc-cta-btn" onClick={handleShuffle} disabled={recovering}>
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
                <p className="tc-random-note">Mélange cryptographique · 100 % anonyme, rien n’est sauvegardé</p>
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

          {/* ── 2. Le choix des cartes ── */}
          {phase === 'pick' && (
            <section className="oc-pick" aria-label="Choisissez vos cartes">
              <div className="oc-pick-progress" aria-live="polite">
                <span className="oc-pick-count">
                  {picks.length} / {TOTAL_CARDS}
                </span>
                {PICK_ORDER.map((key) => PILES.find((p) => p.key === key))
                  .map((p) => {
                    const n = livePiles[p.key].length
                    return (
                      <span
                        key={p.key}
                        className={`oc-progress-dot ${n === CARDS_PER_PILE ? 'is-done' : ''} ${p.key === currentPile ? 'is-current' : ''}`}
                      >
                        {p.icon} {p.short} {n}/{CARDS_PER_PILE}
                      </span>
                    )
                  })}
              </div>
              <div className="oc-fan">
                {order.map((n, i) => {
                  const angle = (i / (order.length - 1) - 0.5) * 90
                  const taken = picks.some((p) => p.n === n)
                  return (
                    <button
                      key={n}
                      type="button"
                      className={`oc-fan-card ${taken ? 'is-picked' : ''}`}
                      style={{ '--a': `${angle}deg`, '--i': i }}
                      onClick={() => handlePick(n)}
                      disabled={taken}
                      aria-label={`Choisir la carte face cachée ${i + 1}`}
                    >
                      <OracleCardBack />
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {/* ── 3. La croix des 5 tas ── */}
          {showCross && (
            <section
              className={`oc-piles ${phase === 'pick' ? 'is-filling' : ''}`}
              ref={crossRef}
              aria-label="Tirage en croix, cinq tas de trois cartes"
            >
              {PILES.map((pile, pi) => {
                const pileCardsNow = livePiles[pile.key]
                const sum = summary.find((s) => s.key === pile.key)
                const empty = phase === 'pick' ? CARDS_PER_PILE - pileCardsNow.length : 0
                return (
                  <div key={pile.key} className={`oc-pile oc-pile-${pile.slot} ${pile.key === currentPile ? 'is-current' : ''}`}>
                    <div className="oc-pile-cards">
                      {pileCardsNow.map((pick, ci) => (
                        <PileCard
                          key={pick.n}
                          pick={pick}
                          up={faceUp}
                          delay={0}
                          flipDelay={phase === 'revealed' ? (pi * 3 + ci) * FLIP_STEP_MS : 0}
                        />
                      ))}
                      {Array.from({ length: empty }).map((_, k) => (
                        <div key={`empty-${k}`} className="oc-pile-card oc-pile-empty" aria-hidden="true" />
                      ))}
                    </div>
                    <div className="oc-pile-label">
                      <strong>
                        <span aria-hidden="true">{pile.icon}</span> {pile.short}
                      </strong>
                      {faceUp && sum && (
                        <em className={`oc-tendency oc-tendency-${sum.tendency.tone}`}>
                          {sum.tendency.icon} {sum.tendency.label}
                        </em>
                      )}
                    </div>
                  </div>
                )
              })}
            </section>
          )}

          {/* ── 4. Aperçu gratuit + déblocage ── */}
          {phase === 'revealed' && deal && (
            <section className="oc-reading oc-preview" aria-label="Aperçu de votre tirage">
              <header className="oc-reading-head">
                <span className="oc-reading-kicker">Ce que les tas laissent paraître</span>
              </header>
              {question.trim() && <p className="oc-question-quote">« {question.trim()} »</p>}
              <ul className="oc-summary">
                {summary.map((s) => (
                  <li key={s.key} className="oc-summary-row">
                    <span className="oc-summary-pile">
                      <span aria-hidden="true">{s.icon}</span> {s.label}
                    </span>
                    <span className="oc-summary-cards">
                      {s.cards.map((c) => c.name + (c.reversed ? ' ↻' : '')).join(' · ')}
                    </span>
                    <em className={`oc-tendency oc-tendency-${s.tendency.tone}`}>
                      {s.tendency.icon} {s.tendency.label}
                    </em>
                  </li>
                ))}
              </ul>
              <OraclePaywall draw={deal.draw} question={question.trim()} onUnlocked={handleUnlocked} />
            </section>
          )}

          {phase === 'revealed' && (
            <div className="tc-inline-ad-wrap">
              <OracleAdSlot slotKey="postDrawBanner" variant="inline" />
            </div>
          )}

          {/* ── 5. La lecture de Séléné ── */}
          {phase === 'reading' && reading && (
            <article className="oc-reading oc-irma" ref={readingRef} aria-live="polite">
              <header className="oc-reading-head">
                <span className="oc-reading-kicker">☾ La lecture de Séléné</span>
                {reading.answer && (
                  <div className={`oc-verdict oc-verdict-${reading.answer.tone}`}>
                    <span className="oc-verdict-label">{reading.answer.label}</span>
                    <span className="oc-verdict-text">{reading.answer.text}</span>
                  </div>
                )}
              </header>

              {reading.question && <p className="oc-question-quote">« {reading.question} »</p>}
              <p className="oc-para oc-irma-intro oc-step" style={{ '--d': 0 }}>{reading.intro}</p>

              {reading.piles.map((p, i) => (
                <section key={p.key} className="oc-irma-pile oc-step" style={{ '--d': i + 1 }}>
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
                    <p key={j} className={`oc-para ${j === p.paragraphs.length - 1 ? 'oc-insight' : ''}`}>
                      {t}
                    </p>
                  ))}
                </section>
              ))}

              <div className="oc-step" style={{ '--d': 6 }}>
                {reading.synthesis.map((t) => (
                  <p key={t} className="oc-para">{t}</p>
                ))}
              </div>

              <div className="oc-meta-grid oc-step" style={{ '--d': 7 }}>
                <div className="oc-meta">
                  <h4>
                    <span aria-hidden="true">{reading.moon?.symbol || '☾'}</span> Quand ?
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

              <div className="oc-reading-actions">
                <button type="button" className="tc-cta-btn" onClick={handleRestart}>
                  Nouveau tirage
                </button>
                <button type="button" className="oc-ghost-btn" onClick={handleCopy}>
                  {copied ? 'Lecture copiée ✓' : 'Copier ma lecture'}
                </button>
              </div>
              <p className="oc-pay-note">Gardez-la précieusement : rien n’est sauvegardé, la lecture disparaît si vous quittez la page.</p>
            </article>
          )}

          {phase === 'reading' && (
            <section className="tc-dual-ads" aria-label="Espaces partenaires">
              <OracleAdSlot slotKey="midRectLeft" variant="rectangle" />
              <OracleAdSlot slotKey="midRectRight" variant="rectangle" />
            </section>
          )}

          {/* ── Grimoire ── */}
          <section className="tc-grimoire oc-grimoire">
            <div className="tc-section-head">
              <span className="tc-section-ornament" aria-hidden="true">✧</span>
              <h2>La croix des cinq tas</h2>
              <p>Vous choisissez vous-même quinze cartes, rangées en cinq tas de trois disposés en croix.</p>
            </div>
            <ol className="oc-legend">
              <li><strong>En haut — Projets &amp; travail :</strong> ambitions, emploi, études, démarches.</li>
              <li><strong>À gauche — Amour :</strong> le cœur, le couple, les rencontres.</li>
              <li><strong>Au centre — Vous :</strong> votre énergie, votre état d’esprit, ce que vous portez.</li>
              <li><strong>À droite — Famille &amp; proches :</strong> la maison, les enfants, les amis.</li>
              <li><strong>En bas — Argent :</strong> finances, achats, rentrées et dépenses.</li>
            </ol>
            <p className="oc-legend-note">
              Dans chaque tas, la première carte dit ce qui est, la deuxième ce qui agit, la troisième ce qui vient.
              L’Oracle Terre &amp; Ciel compte {DECK_SIZE} cartes, dont quatre cartes de saison qui datent les
              événements et huit personnages ; certaines changent de sens lorsqu’elles sortent à l’envers (↻).{' '}
              <Link to="/oracle/oui-medite">Besoin d’une réponse simple ? Tirez la carte Oui ou Médite.</Link>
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
            <p>Oracle Terre &amp; Ciel — tirage à but de divertissement. Les cartes ne remplacent pas l’avis d’un professionnel.</p>
            <OracleContact />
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
