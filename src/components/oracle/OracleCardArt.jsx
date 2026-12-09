// Faces des 32 cartes de l'Oracle Terre & Ciel — gravures SVG originales générées par code.
// Chaque carte : fond Ciel (indigo) ou Terre (terracotta), cadre doré, numéro romain,
// emblème dessiné au trait d'or, nom gravé en bas.

const ROMAN = [
  '', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV',
  'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI',
  'XXVII', 'XXVIII', 'XXIX', 'XXX', 'XXXI', 'XXXII',
]

function rays(n, r1, r2, offset = 0) {
  let d = ''
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + offset
    d += `M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)}L${(Math.cos(a) * r2).toFixed(1)} ${(Math.sin(a) * r2).toFixed(1)}`
  }
  return d
}

function star(points, ro, ri, cx = 0, cy = 0) {
  let d = ''
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? ro : ri
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2
    d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`
  }
  return d + 'Z'
}

const CLOUD = 'M-40 10 a16 16 0 0 1 6-28 a22 22 0 0 1 40-6 a18 18 0 0 1 32 14 a12 12 0 0 1-4 20 Z'

/** Emblème centré en (0,0), tient dans un carré de ±60. */
function Glyph({ id }) {
  switch (id) {
    case 'aube':
      return (
        <g>
          <path d="M-36 14 A36 36 0 0 1 36 14" />
          <path d={rays(9, 44, 60, Math.PI)} transform="translate(0 14)" clipPath="url(#ocTopHalf)" />
          <path d="M-60 14 H60 M-46 26 H46 M-30 38 H30" />
        </g>
      )
    case 'soleil':
      return (
        <g>
          <circle r="28" className="oc-fill" />
          <circle r="20" />
          <path d={rays(16, 36, 58)} />
          <path d={rays(16, 36, 46, Math.PI / 16)} />
        </g>
      )
    case 'lune':
      return (
        <g>
          <path d="M10 -44 A46 46 0 1 0 10 44 A36 36 0 1 1 10 -44 Z" className="oc-fill" />
          <path d="M-58 -6 Q-20 -14 20 -4 T58 -6 M-58 14 Q-18 6 22 16 T58 12" opacity="0.7" />
        </g>
      )
    case 'etoile':
      return (
        <g>
          <path d={star(8, 50, 18)} className="oc-fill" />
          <path d={star(4, 8, 3, -46, -40)} />
          <path d={star(4, 6, 2.4, 44, 34)} />
          <path d={star(4, 6, 2.4, 40, -46)} />
        </g>
      )
    case 'vent':
      return (
        <g>
          <path d="M-56 -20 H24 a14 14 0 1 0 -14 -14" />
          <path d="M-56 0 H40 a12 12 0 1 1 -12 12" />
          <path d="M-56 22 H8 a10 10 0 1 1 -10 10" />
        </g>
      )
    case 'orage':
      return (
        <g>
          <path d={CLOUD} transform="translate(0 -18)" className="oc-fill" />
          <path d="M4 -2 L-12 26 H4 L-8 56 L20 18 H4 L16 -2 Z" className="oc-fill-strong" />
        </g>
      )
    case 'arc':
      return (
        <g>
          {[52, 44, 36, 28, 20].map((r) => (
            <path key={r} d={`M${-r} 24 A${r} ${r} 0 0 1 ${r} 24`} />
          ))}
          <path d="M-60 24 H-44 M44 24 H60" />
          <path d="M-50 38 q6 -6 12 0 t12 0 M26 38 q6 -6 12 0 t12 0" opacity="0.7" />
        </g>
      )
    case 'comete':
      return (
        <g>
          <circle cx="26" cy="-26" r="14" className="oc-fill" />
          <path d="M14 -16 L-54 52 M18 -10 L-40 56 M8 -20 L-56 40" />
          <path d={star(4, 7, 2.5, -40, -36)} />
        </g>
      )
    case 'oiseau':
      return (
        <g>
          <path d="M-58 -10 Q-30 -40 0 -4 Q30 -40 58 -10 Q30 -22 0 14 Q-30 -22 -58 -10 Z" className="oc-fill" />
          <rect x="-10" y="20" width="20" height="14" rx="2" />
          <path d="M-10 20 L0 28 L10 20" />
          <path d="M0 14 V20" />
        </g>
      )
    case 'nuage':
      return (
        <g>
          <path d={CLOUD} transform="translate(0 4) scale(1.15)" className="oc-fill" />
          <circle cx="30" cy="-34" r="12" opacity="0.5" />
        </g>
      )
    case 'constellation': {
      const pts = [[-48, -30], [-18, -44], [10, -20], [40, -36], [30, 10], [-6, 26], [-40, 20]]
      return (
        <g>
          <path d={'M' + pts.map((p) => p.join(' ')).join(' L') + ' Z M10 -20 L-6 26'} opacity="0.75" />
          {pts.map(([x, y], i) => (
            <path key={i} d={star(4, 7, 2.5, x, y)} className="oc-fill-strong" />
          ))}
        </g>
      )
    }
    case 'eclipse':
      return (
        <g>
          <path d={rays(24, 40, 58)} />
          <circle r="36" />
          <circle r="32" className="oc-dark" />
        </g>
      )
    case 'pluie':
      return (
        <g>
          <path d={CLOUD} transform="translate(0 -24)" className="oc-fill" />
          {[-30, -12, 6, 24].map((x, i) => (
            <path key={x} d={`M${x} ${4 + (i % 2) * 8} l-6 14 M${x + 4} ${30 + (i % 2) * 6} l-6 14`} />
          ))}
        </g>
      )
    case 'zenith':
      return (
        <g>
          <circle cy="-26" r="20" className="oc-fill" />
          <path d={rays(12, 26, 38)} transform="translate(0 -26)" />
          <path d="M0 0 V48 M-56 48 H56 M-40 56 H40" />
        </g>
      )
    case 'crepuscule':
      return (
        <g>
          <path d="M-30 20 A30 30 0 0 1 30 20" className="oc-fill" />
          <path d="M-60 20 H60 M-50 30 H50 M-38 40 H38 M-24 50 H24" />
          <path d="M-52 -30 q8 -6 16 0 M30 -42 q8 -6 16 0" opacity="0.7" />
        </g>
      )
    case 'voielactee':
      return (
        <g>
          <path d="M-60 40 Q-10 10 60 -40 M-60 20 Q-20 -6 50 -56" opacity="0.6" />
          {Array.from({ length: 22 }).map((_, i) => {
            const t = i / 21
            const x = -56 + t * 112
            const y = 36 - t * 86 + Math.sin(i * 2.3) * 9
            const r = 1.4 + ((i * 7) % 4) * 0.7
            return <circle key={i} cx={x} cy={y} r={r} className="oc-fill-strong" />
          })}
        </g>
      )
    case 'graine':
      return (
        <g>
          <path d="M-60 30 Q0 20 60 30" />
          <ellipse cy="40" rx="12" ry="8" className="oc-fill" />
          <path d="M0 32 C0 10 -4 -6 0 -30" />
          <path d="M0 -10 C-24 -16 -30 -34 -30 -40 C-12 -38 -2 -28 0 -10 Z" className="oc-fill" />
          <path d="M0 -24 C18 -30 26 -44 26 -50 C10 -48 2 -40 0 -24 Z" className="oc-fill" />
        </g>
      )
    case 'source':
      return (
        <g>
          <path d="M0 -54 C18 -24 26 -10 26 4 A26 26 0 0 1 -26 4 C-26 -10 -18 -24 0 -54 Z" className="oc-fill" />
          <ellipse cy="44" rx="50" ry="8" />
          <ellipse cy="44" rx="32" ry="4.5" />
        </g>
      )
    case 'chene':
      return (
        <g>
          <circle cx="-20" cy="-26" r="22" className="oc-fill" />
          <circle cx="20" cy="-26" r="22" className="oc-fill" />
          <circle cy="-42" r="22" className="oc-fill" />
          <path d="M-6 -6 V34 M6 -6 V34 M-6 34 Q-24 44 -40 50 M6 34 Q24 44 40 50 M0 34 V54" />
        </g>
      )
    case 'rose':
      return (
        <g>
          <circle cy="-18" r="30" className="oc-fill" />
          <path d="M0 -18 m-6 0 a6 6 0 1 1 12 0 a12 12 0 1 1 -24 0 a18 18 0 1 1 36 0 a24 24 0 1 1 -48 0" />
          <path d="M0 12 V58 M0 30 Q-22 22 -28 34 Q-12 40 0 30 M0 44 Q20 36 26 46 Q10 52 0 44" />
        </g>
      )
    case 'pont':
      return (
        <g>
          <path d="M-60 0 H60 M-60 -8 H60" />
          <path d="M-44 0 V40 M44 0 V40" />
          <path d="M-44 40 A44 36 0 0 1 44 40" className="oc-fill" />
          <path d="M-60 48 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" opacity="0.7" />
        </g>
      )
    case 'montagne':
      return (
        <g>
          <path d="M-60 46 L-20 -34 L4 8 L22 -14 L60 46 Z" className="oc-fill" />
          <path d="M-28 -18 L-20 -34 L-12 -18 L-18 -22 Z" className="oc-fill-strong" />
          <path d="M-60 46 H60" />
        </g>
      )
    case 'labyrinthe':
      return (
        <g>
          <path d="M-50 -50 H50 V50 H6 M-6 50 H-50 V-50" />
          <path d="M-36 -36 H8 M20 -36 H36 V36 H-36 V-36" />
          <path d="M-22 -22 H22 V22 H-6 M-14 22 H-22 V-22" />
          <circle r="5" className="oc-fill-strong" />
        </g>
      )
    case 'maison':
      return (
        <g>
          <path d="M-44 -6 L0 -48 L44 -6 V46 H-44 Z" className="oc-fill" />
          <path d="M-52 0 L0 -52 L52 0" />
          <rect x="-12" y="16" width="24" height="30" />
          <rect x="-34" y="4" width="14" height="14" className="oc-fill-strong" />
          <rect x="20" y="4" width="14" height="14" className="oc-fill-strong" />
          <path d="M22 -36 V-54 H32 V-28" />
        </g>
      )
    case 'cle':
      return (
        <g transform="rotate(-35)">
          <circle cx="-30" r="20" className="oc-fill" />
          <circle cx="-30" r="8" className="oc-dark" />
          <path d="M-10 0 H58 M40 0 V14 M50 0 V12 M58 0 V16" />
        </g>
      )
    case 'serpent':
      return (
        <g>
          <path d="M-40 50 C-60 30 -20 18 0 18 C30 18 50 0 30 -16 C10 -32 -30 -20 -20 -40 C-14 -52 10 -54 22 -46" />
          <path d="M-36 50 C-52 32 -18 24 0 24 C34 24 58 2 34 -20 C12 -38 -24 -24 -14 -42 C-10 -50 8 -52 18 -44" opacity="0.7" />
          <circle cx="24" cy="-48" r="5" className="oc-fill-strong" />
        </g>
      )
    case 'moisson':
      return (
        <g>
          {[-24, 0, 24].map((x, i) => (
            <g key={x} transform={`translate(${x} 0) rotate(${(i - 1) * 12})`}>
              <path d="M0 54 V-40" />
              {[-34, -22, -10, 2].map((y) => (
                <g key={y}>
                  <ellipse cx="-6" cy={y} rx="4" ry="8" transform={`rotate(-25 -6 ${y})`} className="oc-fill" />
                  <ellipse cx="6" cy={y} rx="4" ry="8" transform={`rotate(25 6 ${y})`} className="oc-fill" />
                </g>
              ))}
            </g>
          ))}
          <path d="M-30 30 Q0 40 30 30" />
        </g>
      )
    case 'puits':
      return (
        <g>
          <ellipse cy="0" rx="40" ry="10" />
          <path d="M-40 0 V44 A40 10 0 0 0 40 44 V0" className="oc-fill" />
          <path d="M-34 0 V-44 M34 0 V-44 M-44 -44 H44 M0 -44 V-14" />
          <path d={star(4, 6, 2.2, 0, 4)} className="oc-fill-strong" />
        </g>
      )
    case 'feu':
      return (
        <g>
          <path d="M0 -54 C20 -24 34 -10 26 16 C22 30 10 36 0 36 C-10 36 -22 30 -26 16 C-34 -10 -12 -18 -8 -36 C-2 -24 6 -26 0 -54 Z" className="oc-fill" />
          <path d="M0 -10 C10 6 14 16 6 28 C2 32 -6 32 -8 26 C-12 14 -2 6 0 -10 Z" className="oc-fill-strong" />
          <path d="M-46 50 L46 38 M-46 38 L46 50" />
        </g>
      )
    case 'racines':
      return (
        <g>
          <path d="M-60 -30 H60" />
          <path d="M0 -50 V-30" />
          <path d="M0 -30 C0 -6 -20 4 -30 24 C-36 36 -50 40 -56 50 M-30 24 C-24 34 -22 44 -26 56 M0 -30 C2 -4 14 8 22 22 C30 36 48 40 54 52 M22 22 C18 34 16 44 20 56 M0 -30 V56 M0 20 C-8 30 -12 40 -10 52" />
        </g>
      )
    case 'pierre':
      return (
        <g>
          <path d="M-46 40 L-52 -4 L-24 -38 L22 -44 L52 -10 L44 36 Z" className="oc-fill" />
          <path d="M-24 -38 L-10 0 L22 -44 M-10 0 L44 36 M-10 0 L-52 -4" opacity="0.7" />
          <path d="M30 -60 L46 -48 M40 -54 L20 -30" />
        </g>
      )
    case 'cristal':
      return (
        <g>
          <path d="M0 -56 L26 -28 L26 30 L0 54 L-26 30 L-26 -28 Z" className="oc-fill" />
          <path d="M0 -56 V54 M-26 -28 L0 -14 L26 -28 M-26 30 L0 16 L26 30" />
          <path d={rays(8, 62, 70)} opacity="0.7" />
        </g>
      )
    default:
      return <path d={star(8, 40, 16)} />
  }
}

export function OracleCardFace({ card }) {
  const isCiel = card.realm === 'ciel'
  const gid = `oc-bg-${card.id}`
  return (
    <svg viewBox="0 0 240 380" className="oc-card-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={card.name}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          {isCiel ? (
            <>
              <stop offset="0%" stopColor="#0A1630" />
              <stop offset="60%" stopColor="#1B3260" />
              <stop offset="100%" stopColor="#2C3F70" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#3A1C14" />
              <stop offset="55%" stopColor="#6E3523" />
              <stop offset="100%" stopColor="#8E4A2E" />
            </>
          )}
        </linearGradient>
        <radialGradient id={`${gid}-glow`} cx="50%" cy="44%" r="46%">
          <stop offset="0%" stopColor="#F2D38C" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#F2D38C" stopOpacity="0" />
        </radialGradient>
        <clipPath id="ocTopHalf">
          <rect x="-80" y="-80" width="160" height="80" />
        </clipPath>
      </defs>

      <rect width="240" height="380" rx="16" fill={`url(#${gid})`} />
      <rect width="240" height="380" rx="16" fill={`url(#${gid}-glow)`} />
      <rect x="9" y="9" width="222" height="362" rx="11" fill="none" stroke="#D9B061" strokeWidth="1.3" />
      <rect x="16" y="16" width="208" height="348" rx="8" fill="none" stroke="#D9B061" strokeWidth="0.6" strokeDasharray="2 3" opacity="0.6" />

      {/* Numéro */}
      <text x="120" y="46" textAnchor="middle" className="oc-numeral">
        {ROMAN[card.n]}
      </text>
      <path d="M86 56 H154" stroke="#D9B061" strokeWidth="0.8" opacity="0.6" />

      {/* Médaillon de l'emblème */}
      <circle cx="120" cy="172" r="80" fill="none" stroke="#D9B061" strokeWidth="0.8" opacity="0.45" />
      <circle cx="120" cy="172" r="86" fill="none" stroke="#D9B061" strokeWidth="0.5" strokeDasharray="1 4" opacity="0.6" />
      <g transform="translate(120 172)" className="oc-glyph">
        <Glyph id={card.id} />
      </g>

      {/* Règne */}
      <text x="120" y="282" textAnchor="middle" className="oc-realm">
        {isCiel ? '☽ CIEL ☽' : '◆ TERRE ◆'}
      </text>

      {/* Cartouche du nom */}
      <path d="M30 302 H210 L218 322 L210 342 H30 L22 322 Z" fill="rgba(9,19,36,0.55)" stroke="#D9B061" strokeWidth="1" />
      <text x="120" y="328" textAnchor="middle" className="oc-name">
        {card.name.toUpperCase()}
      </text>
    </svg>
  )
}

export function OracleCardBack() {
  return (
    <svg viewBox="0 0 240 380" className="oc-card-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="ocBackBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0C172B" />
          <stop offset="48%" stopColor="#182842" />
          <stop offset="52%" stopColor="#2B2120" />
          <stop offset="100%" stopColor="#3B1F17" />
        </linearGradient>
      </defs>
      <rect width="240" height="380" rx="16" fill="url(#ocBackBg)" />
      <rect x="9" y="9" width="222" height="362" rx="11" fill="none" stroke="#D9B061" strokeWidth="1.3" />
      <rect x="18" y="18" width="204" height="344" rx="8" fill="none" stroke="#D9B061" strokeWidth="0.6" strokeDasharray="2 3" opacity="0.55" />
      <g transform="translate(120 190)" className="oc-glyph">
        <circle r="54" />
        <circle r="44" opacity="0.6" />
        <path d={rays(24, 58, 74)} opacity="0.8" />
        <path d="M-44 0 H44" />
        <path d="M-30 0 A30 30 0 0 1 30 0" className="oc-fill" />
        <path d="M-22 10 L0 34 L22 10 Z" className="oc-fill" />
        <path d={star(4, 7, 2.5, 0, -88)} className="oc-fill-strong" />
        <path d={star(4, 7, 2.5, 0, 88)} className="oc-fill-strong" />
      </g>
      <text x="120" y="340" textAnchor="middle" className="oc-back-title">
        TERRE &amp; CIEL
      </text>
    </svg>
  )
}
