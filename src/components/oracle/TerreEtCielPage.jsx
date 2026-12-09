import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CardBackArt, CardMediteArt, CardOuiArt } from './CardArtwork'
import CelestialCanvas from './CelestialCanvas'
import OracleAdSlot from './OracleAdSlot'
import { playMediteReveal, playOuiReveal, playShuffleChime } from './oracleAudio'
import './TerreEtCiel.css'

const OUI_WHISPERS = [
  'Le ciel se dégage. L’élan est juste : avance avec confiance.',
  'Les vents portent ton intention. Ce chemin t’est ouvert.',
  'La lumière confirme ton intuition. Ose faire le premier pas.',
  'L’horizon répond favorablement. Accueille cette ouverture.',
  'Ton désir trouve son écho dans les hauteurs. Fais-toi confiance.',
  'La clarté t’accompagne aujourd’hui. Le moment est propice.',
  'Un souffle neuf soutient ta décision. Laisse-toi porter.',
]

const MEDITE_WHISPERS = [
  'La terre t’invite au silence. Laisse l’idée mûrir avant d’agir.',
  'Prends racine dans l’instant présent : une nuance demande ton attention.',
  'Rien ne presse. Écoute ce que ton intuition murmure sous la surface.',
  'Le temps travaille en secret pour toi. Observe avant de trancher.',
  'Recentre-toi et reformule l’essentiel : la réponse est déjà en toi.',
  'La terre garde ses trésors pour qui sait patienter. Accorde-toi du recul.',
  'Ralentis le pas. Ce temps de pause éclairera bientôt ta décision.',
]

function cryptoRandomInt(max) {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1)
    window.crypto.getRandomValues(arr)
    return arr[0] % max
  }
  return Math.floor(Math.random() * max)
}

/** Tirage cryptographique strictement uniforme 50% OUI / 50% MÉDITE */
function drawTrueRandomCard() {
  let isOui
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1)
    window.crypto.getRandomValues(arr)
    isOui = (arr[0] & 1) === 0
  } else {
    isOui = Math.random() < 0.5
  }

  if (isOui) {
    return {
      outcome: 'oui',
      title: 'OUI',
      element: 'Le Souffle du Ciel',
      whisper: OUI_WHISPERS[cryptoRandomInt(OUI_WHISPERS.length)],
      drawnAt: Date.now(),
    }
  }
  return {
    outcome: 'medite',
    title: 'MÉDITE',
    element: 'L’Ancrage de la Terre',
    whisper: MEDITE_WHISPERS[cryptoRandomInt(MEDITE_WHISPERS.length)],
    drawnAt: Date.now(),
  }
}

export default function TerreEtCielPage() {
  const [phase, setPhase] = useState('idle') // 'idle' | 'shuffling' | 'revealed'
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [mobileAdVisible, setMobileAdVisible] = useState(true)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 })

  const timersRef = useRef([])
  const cardWrapRef = useRef(null)

  // Polices Cinzel + Cormorant Garamond + meta noindex chargés uniquement sur cette page cachée
  useEffect(() => {
    const prevTitle = document.title
    document.title = 'Terre & Ciel — Tirage de l’Oracle'

    const fontId = 'tc-oracle-fonts'
    let fontLink = document.getElementById(fontId)
    if (!fontLink) {
      fontLink = document.createElement('link')
      fontLink.id = fontId
      fontLink.rel = 'stylesheet'
      fontLink.href =
        'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&display=swap'
      document.head.appendChild(fontLink)
    }

    const robotsMeta = document.createElement('meta')
    robotsMeta.name = 'robots'
    robotsMeta.content = 'noindex, nofollow, noarchive'
    robotsMeta.setAttribute('data-tc-hidden', 'true')
    document.head.appendChild(robotsMeta)

    return () => {
      document.title = prevTitle
      robotsMeta.remove()
      timersRef.current.forEach(clearTimeout)
      timersRef.current = []
    }
  }, [])

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
  }

  const handleDraw = useCallback(() => {
    if (phase === 'shuffling') return
    clearTimers()

    if (soundEnabled) {
      playShuffleChime()
    }

    setPhase('shuffling')
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })

    // Prépare la carte 100% aléatoire juste avant la révélation
    const revealTimer = setTimeout(() => {
      const drawn = drawTrueRandomCard()
      setResult(drawn)
      setPhase('revealed')
      setHistory((prev) => [drawn, ...prev].slice(0, 8))

      if (soundEnabled) {
        if (drawn.outcome === 'oui') playOuiReveal()
        else playMediteReveal()
      }
    }, 1050)

    timersRef.current.push(revealTimer)
  }, [phase, soundEnabled])

  const handleReset = useCallback(() => {
    if (phase === 'shuffling') return
    clearTimers()
    setPhase('idle')
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })
    const clearResultTimer = setTimeout(() => {
      setResult(null)
    }, 360)
    timersRef.current.push(clearResultTimer)
  }, [phase])

  const handleCardPointerMove = (e) => {
    if (phase === 'shuffling') return
    const el = cardWrapRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const rx = (0.5 - py) * 14
    const ry = (px - 0.5) * 14
    setTilt({
      rx: Number(rx.toFixed(2)),
      ry: Number(ry.toFixed(2)),
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    })
  }

  const handleCardPointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })
  }

  const mood =
    phase === 'shuffling'
      ? 'shuffling'
      : phase === 'revealed' && result
      ? result.outcome
      : 'neutral'

  const isFlipped = phase === 'revealed' && result !== null

  return (
    <div className={`tc-root tc-mood-${mood}`}>
      {/* Arrière-plan atmosphérique Terre & Ciel + Toile d'étoiles et braises */}
      <div className="tc-backdrop" aria-hidden="true" />
      <div className="tc-horizon-glow" aria-hidden="true" />
      <div className="tc-grain" aria-hidden="true" />
      <CelestialCanvas mood={mood} />

      {/* En-tête minimaliste */}
      <header className="tc-header">
        <div className="tc-brand">
          <span className="tc-brand-sigil" aria-hidden="true">
            ☀
          </span>
          <span className="tc-brand-name">TERRE &amp; CIEL</span>
          <span className="tc-brand-sep" aria-hidden="true">
            ·
          </span>
          <span className="tc-brand-tag">Oracle Secret</span>
        </div>

        <button
          type="button"
          className="tc-sound-btn"
          onClick={() => setSoundEnabled((v) => !v)}
          aria-pressed={soundEnabled}
          title={soundEnabled ? 'Couper les sons rituels' : 'Activer les sons rituels'}
        >
          <span aria-hidden="true">{soundEnabled ? '♪' : '✕'}</span>
          <span>{soundEnabled ? 'Son actif' : 'Muet'}</span>
        </button>
      </header>

      {/* 1. Bannière publicitaire haute (Leaderboard 728x90 / Mobile 320x50) */}
      <div className="tc-top-ad-wrap">
        <OracleAdSlot slotKey="topLeaderboard" variant="leaderboard" />
      </div>

      {/* Corps principal : Skyscraper Gauche | Autel du Tirage | Skyscraper Droit */}
      <div className="tc-stage-grid">
        {/* 2. Skyscraper Gauche (Desktop XL) */}
        <div className="tc-side-col tc-side-left">
          <div className="tc-sticky-rail">
            <OracleAdSlot slotKey="leftSkyscraper" variant="skyscraper" />
          </div>
        </div>

        {/* Colonne Centrale : L'Autel du Tirage */}
        <main className="tc-main">
          <section className="tc-hero">
            <p className="tc-kicker">Tirage Aléatoire · 50 / 50</p>
            <h1 className="tc-title">
              Terre <span>&amp;</span> Ciel
            </h1>
            <p className="tc-subtitle">
              {phase === 'idle' &&
                'Faites le silence un instant, posez votre question dans votre tête, puis touchez la carte.'}
              {phase === 'shuffling' &&
                'Les cartes se mêlent entre la terre et les étoiles…'}
              {phase === 'revealed' &&
                result &&
                (result.outcome === 'oui'
                  ? 'Le Ciel vous répond par une ouverture lumineuse.'
                  : 'La Terre vous invite à la patience et au recul.')}
            </p>
          </section>

          {/* Autel de la carte 3D */}
          <section className="tc-altar" aria-live="polite">
            <div className={`tc-aura tc-aura-${mood}`} aria-hidden="true" />

            <div
              ref={cardWrapRef}
              className={`tc-deck-stage ${phase === 'shuffling' ? 'is-shuffling' : ''} ${
                isFlipped ? 'is-flipped' : ''
              }`}
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
            >
              {/* Cartes fantômes du paquet (profondeur + éventail au mélange) */}
              <div className="tc-ghost-card tc-ghost-1" aria-hidden="true" />
              <div className="tc-ghost-card tc-ghost-2" aria-hidden="true" />

              {/* Carte principale cliquable en 3D */}
              <button
                type="button"
                className="tc-card-button"
                onClick={isFlipped ? handleReset : handleDraw}
                disabled={phase === 'shuffling'}
                aria-label={
                  isFlipped
                    ? `Carte tirée : ${result?.title}. Cliquez pour reposer une question.`
                    : 'Tirer une carte aléatoire Oui ou Médite'
                }
                style={{
                  '--rx': `${tilt.rx}deg`,
                  '--ry': `${tilt.ry}deg`,
                  '--gx': `${tilt.gx}%`,
                  '--gy': `${tilt.gy}%`,
                }}
              >
                <div className="tc-card-inner">
                  {/* Dos de la carte */}
                  <div className="tc-card-face tc-card-back">
                    <CardBackArt />
                    <div className="tc-card-sheen" aria-hidden="true" />
                    {phase === 'idle' && (
                      <span className="tc-tap-hint">Toucher pour tirer</span>
                    )}
                  </div>

                  {/* Face révélée : OUI ou MÉDITE */}
                  <div className="tc-card-face tc-card-front">
                    {result?.outcome === 'oui' ? <CardOuiArt /> : <CardMediteArt />}
                    <div className="tc-card-sheen" aria-hidden="true" />
                  </div>
                </div>
              </button>
            </div>

            {/* Zone de verdict & contrôles */}
            <div className="tc-response-area">
              {phase === 'idle' && (
                <div className="tc-action-stack">
                  <button type="button" className="tc-cta-btn" onClick={handleDraw}>
                    <span className="tc-cta-star" aria-hidden="true">
                      ✦
                    </span>
                    Tirer une carte
                    <span className="tc-cta-star" aria-hidden="true">
                      ✦
                    </span>
                  </button>
                  <p className="tc-random-note">
                    Hasard cryptographique pur · Aucune donnée enregistrée
                  </p>
                </div>
              )}

              {phase === 'shuffling' && (
                <div className="tc-shuffling-pill">
                  <span className="tc-spinner" aria-hidden="true" />
                  <span>Tirage en cours…</span>
                </div>
              )}

              {phase === 'revealed' && result && (
                <div className={`tc-verdict-box tc-verdict-${result.outcome}`}>
                  <div className="tc-verdict-header">
                    <span className="tc-verdict-element">{result.element}</span>
                    <h2 className="tc-verdict-word">{result.title}</h2>
                  </div>
                  <p className="tc-verdict-whisper">« {result.whisper} »</p>
                  <div className="tc-verdict-actions">
                    <button type="button" className="tc-cta-btn" onClick={handleReset}>
                      Poser une nouvelle question
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Historique discret de la session */}
            {history.length > 0 && (
              <div className="tc-history" aria-label="Historique de vos tirages de la session">
                <span className="tc-history-label">Vos tirages :</span>
                <div className="tc-history-pills">
                  {history.map((item) => (
                    <span
                      key={item.drawnAt}
                      className={`tc-history-chip tc-chip-${item.outcome}`}
                      title={item.whisper}
                    >
                      <span aria-hidden="true">{item.outcome === 'oui' ? '☀' : '☾'}</span>
                      {item.title}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 4. Encart publicitaire Post-Tirage (juste sous l'autel) */}
          <div className="tc-inline-ad-wrap">
            <OracleAdSlot slotKey="postDrawBanner" variant="inline" />
          </div>

          {/* 5. Double Pavé 300×250 (haute performance AdSense) */}
          <section className="tc-dual-ads" aria-label="Espaces partenaires">
            <OracleAdSlot slotKey="midRectLeft" variant="rectangle" />
            <OracleAdSlot slotKey="midRectRight" variant="rectangle" />
          </section>

          {/* Grimoire éditorial : sens des 2 cartes + conseils de tirage */}
          <section className="tc-grimoire">
            <div className="tc-section-head">
              <span className="tc-section-ornament" aria-hidden="true">
                ✧
              </span>
              <h2>L’Esprit de Terre &amp; Ciel</h2>
              <p>
                Deux arcanes essentiels, un tirage rigoureusement équiprobable, pour éclairer un
                doute en quelques secondes.
              </p>
            </div>

            <div className="tc-arcane-grid">
              <article className="tc-arcane-card tc-arcane-oui">
                <div className="tc-arcane-badge">I · Le Ciel</div>
                <h3>La Carte OUI</h3>
                <p>
                  Symbole d’ouverture, de clarté et d’élan. Elle répond positivement à votre
                  intention et vous encourage à suivre l’intuition qui vous habitait au moment du
                  clic.
                </p>
              </article>

              <article className="tc-arcane-card tc-arcane-medite">
                <div className="tc-arcane-badge">II · La Terre</div>
                <h3>La Carte MÉDITE</h3>
                <p>
                  Symbole d’ancrage, de maturité et de recul. Plutôt qu’un refus sec, la Terre vous
                  invite à suspendre votre jugement, observer les détails et laisser décanter votre
                  question.
                </p>
              </article>
            </div>

            <div className="tc-ritual-steps">
              <h3>Comment réussir votre tirage ?</h3>
              <ol>
                <li>
                  <strong>Formulez une question fermée</strong> mentalement, de manière claire et
                  sincère.
                </li>
                <li>
                  <strong>Respirez profondément</strong> et cliquez sur le paquet lorsque vous vous
                  sentez prêt.
                </li>
                <li>
                  <strong>Accueillez la première carte</strong> sans multiplier le même tirage :
                  votre première réaction face au résultat révèle déjà beaucoup.
                </li>
              </ol>
            </div>

            {/* Teaser élégant pour la future V2 : Oracle Gé + Tirage en croix + IA + Stripe 0,99€ */}
            <Link to="/terre-et-ciel/oracle" className="tc-v2-teaser tc-v2-link">
              <div className="tc-v2-badge">Nouveau</div>
              <h3>L’Oracle de Séléné · Tirage en Croix</h3>
              <p>
                Les 32 cartes de l’Oracle Terre &amp; Ciel, un tirage en croix et la lecture
                complète de Séléné, notre voyante : atout, obstacle, évolution, issue et le cœur
                de votre question.
              </p>
              <span className="tc-v2-cta">Consulter l’Oracle →</span>
            </Link>
          </section>

          {/* 6. Bandeau Multiplex / Bas de page */}
          <div className="tc-bottom-ad-wrap">
            <OracleAdSlot slotKey="bottomMultiplex" variant="multiplex" />
          </div>

          <footer className="tc-footer">
            <p>
              Terre &amp; Ciel — Tirage 100 % aléatoire à but ludique et introspectif.
            </p>
          </footer>
        </main>

        {/* 3. Skyscraper Droit (Desktop XL) */}
        <div className="tc-side-col tc-side-right">
          <div className="tc-sticky-rail">
            <OracleAdSlot slotKey="rightSkyscraper" variant="skyscraper" />
          </div>
        </div>
      </div>

      {/* 7. Bannière Ancrée Mobile (320×50 sticky fermable sur petits écrans) */}
      {mobileAdVisible && (
        <div className="tc-mobile-sticky-ad" role="complementary" aria-label="Bannière mobile">
          <button
            type="button"
            className="tc-mobile-ad-close"
            onClick={() => setMobileAdVisible(false)}
            aria-label="Fermer la bannière publicitaire"
          >
            ×
          </button>
          <OracleAdSlot slotKey="mobileSticky" variant="mobile-anchor" compact />
        </div>
      )}
    </div>
  )
}
