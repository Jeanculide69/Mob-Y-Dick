// Faces des 61 cartes de l'Oracle Terre & Ciel — gravures SVG originales générées par code.
// Chaque carte : fond Ciel (indigo), Terre (terracotta), Saison (vert-or) ou Personnage (pourpre),
// cadre doré, numéro romain, emblème au trait d'or, nom gravé en bas.

function toRoman(n) {
  const map = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
  let out = ''
  for (const [v, s] of map) {
    while (n >= v) {
      out += s
      n -= v
    }
  }
  return out
}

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

function spiral(turns, rMax, cx = 0, cy = 0) {
  let d = ''
  const steps = turns * 36
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = t * turns * Math.PI * 2
    const r = t * rMax
    d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`
  }
  return d
}

const HEART = 'M0 14 C-22 -2 -24 -20 -11 -24 C-4 -26 0 -20 0 -15 C0 -20 4 -26 11 -24 C24 -20 22 -2 0 14 Z'
const CLOUD = 'M-40 10 a16 16 0 0 1 6-28 a22 22 0 0 1 40-6 a18 18 0 0 1 32 14 a12 12 0 0 1-4 20 Z'
const GOBLET = 'M-14 -30 H14 C14 -10 8 -2 0 0 C-8 -2 -14 -10 -14 -30 Z M0 0 V22 M-10 24 H10'

/** Silhouette de personnage. kind : femme | homme ; age : jeune | adulte | age ; self : consultant(e) */
function Person({ kind, age, self }) {
  const s = age === 'jeune' ? 0.86 : 1
  return (
    <g transform={`scale(${s})`}>
      {self && <circle r="58" opacity="0.5" />}
      {self && <path d={star(5, 10, 4, 0, -62)} className="oc-fill-strong" />}
      <circle cy="-24" r="13" className="oc-fill" />
      <path
        d={
          kind === 'femme'
            ? 'M-30 52 C-26 20 -16 0 0 -6 C16 0 26 20 30 52 Z'
            : 'M-28 52 V16 C-28 2 -16 -6 0 -6 C16 -6 28 2 28 16 V52 Z'
        }
        className="oc-fill"
      />
      {kind === 'femme' ? (
        <path d="M-6 -52 A10 10 0 1 0 6 -52 A8 8 0 1 1 -6 -52 Z" className="oc-fill-strong" />
      ) : (
        <g transform="translate(0 -54)">
          <circle r="4" className="oc-fill-strong" />
          <path d={rays(8, 7, 11)} />
        </g>
      )}
      {age === 'age' && <path d="M36 -4 V54 M36 -4 q-8 -6 -14 2" />}
      {age === 'jeune' && <path d={star(4, 6, 2.2, -40, 30)} className="oc-fill-strong" />}
    </g>
  )
}

/** Emblème centré en (0,0), tient dans un carré de ±60. */
function Glyph({ id }) {
  switch (id) {
    case 'soleil':
      return (
        <g>
          <circle r="28" className="oc-fill" />
          <circle r="20" />
          <path d={rays(16, 36, 58)} />
          <path d={rays(16, 36, 46, Math.PI / 16)} />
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
    case 'bourgeon':
      return (
        <g>
          <path d="M-36 56 C-20 24 -4 4 18 -50" />
          <path d="M-14 16 C-34 10 -44 -6 -44 -14 C-28 -12 -18 -2 -14 16 Z" className="oc-fill" />
          <path d="M2 -14 C22 -16 34 -30 36 -40 C18 -40 8 -30 2 -14 Z" className="oc-fill" />
          <ellipse cx="18" cy="-52" rx="6" ry="10" transform="rotate(20 18 -52)" className="oc-fill-strong" />
          <circle cx="-26" cy="34" r="5" className="oc-fill-strong" />
          <path d={star(5, 8, 3, 36, 30)} className="oc-fill-strong" />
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
    case 'cite':
      return (
        <g>
          <path d="M-44 52 V-30 H-38 V-38 H-32 V-30 H-24 V-38 H-18 V-30 H-12 V52" className="oc-fill" />
          <path d="M12 52 V-46 H18 V-54 H24 V-46 H32 V-54 H38 V-46 H44 V52" className="oc-fill" />
          <path d="M-12 52 V20 H12 V52 M-60 52 H60" />
          <path d="M-32 -12 v10 M-24 -12 v10 M24 -26 v10 M32 -26 v10 M28 6 v10 M-28 14 v10" />
        </g>
      )
    case 'coeurs':
      return (
        <g>
          <path d={HEART} transform="translate(-18 -4) scale(1.3)" className="oc-fill" />
          <path d={HEART} transform="translate(18 6) scale(1.3)" className="oc-fill" />
          <path d="M-52 40 Q0 70 52 -40" opacity="0.6" />
        </g>
      )
    case 'des':
      return (
        <g>
          <rect x="-50" y="-26" width="44" height="44" rx="7" transform="rotate(-14 -28 -4)" className="oc-fill" />
          <rect x="6" y="-6" width="44" height="44" rx="7" transform="rotate(12 28 16)" className="oc-fill" />
          {[[-38, -14], [-28, -4], [-18, 6]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.6" className="oc-fill-strong" />)}
          {[[18, 6], [38, 10], [16, 26], [36, 30]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" className="oc-fill-strong" />)}
        </g>
      )
    case 'toile':
      return (
        <g>
          <path d={rays(8, 0, 58)} />
          {[14, 28, 42, 56].map((r) => (
            <path key={r} d={star(8, r, r * 0.86)} transform="rotate(22.5)" opacity="0.8" />
          ))}
          <circle cx="14" cy="18" r="6" className="oc-fill-strong" />
          <path d="M14 12 V-6" />
        </g>
      )
    case 'spirale':
      return (
        <g>
          <path d={spiral(3, 32, 6, -6)} />
          <path d="M-52 40 H40 C50 40 52 30 44 26 M-52 40 C-60 30 -52 20 -40 26" />
          <path d="M-50 30 L-58 14 M-44 28 L-46 10" />
        </g>
      )
    case 'barque':
      return (
        <g>
          <path d="M-50 22 H50 L36 40 H-36 Z" className="oc-fill" />
          <path d="M0 22 V-54" />
          <path d="M2 -50 Q40 -20 36 14 H2 Z" className="oc-fill" />
          <path d="M-2 -40 Q-30 -14 -28 14 H-2 Z" className="oc-fill" />
          <path d="M-60 52 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" opacity="0.7" />
        </g>
      )
    case 'criniere':
      return (
        <g>
          {Array.from({ length: 18 }).map((_, i) => {
            const a = (i / 18) * 360
            return <path key={i} d="M0 -26 Q8 -42 0 -58 Q-8 -42 0 -26 Z" transform={`rotate(${a})`} className="oc-fill" />
          })}
          <circle r="26" className="oc-dark" />
          <circle r="26" />
          <circle cx="-9" cy="-6" r="3" className="oc-fill-strong" />
          <circle cx="9" cy="-6" r="3" className="oc-fill-strong" />
          <path d="M-6 8 L0 14 L6 8 M0 14 V18 M-8 20 Q0 26 8 20" />
        </g>
      )
    case 'lame':
      return (
        <g transform="rotate(20)">
          <path d="M0 -60 L9 -40 V12 H-9 V-40 Z" className="oc-fill" />
          <path d="M0 -54 V8" opacity="0.6" />
          <path d="M-26 12 H26 M-26 12 q-6 6 0 10 M26 12 q6 6 0 10" />
          <rect x="-5" y="16" width="10" height="30" rx="2" className="oc-fill" />
          <circle cy="52" r="6" className="oc-fill-strong" />
        </g>
      )
    case 'papillon':
      return (
        <g>
          <path d="M0 -4 C-20 -46 -60 -40 -50 -10 C-44 6 -18 4 0 -4 Z" className="oc-fill" />
          <path d="M0 -4 C20 -46 60 -40 50 -10 C44 6 18 4 0 -4 Z" className="oc-fill" />
          <path d="M0 2 C-14 8 -40 18 -32 38 C-24 50 -6 30 0 2 Z" className="oc-fill" />
          <path d="M0 2 C14 8 40 18 32 38 C24 50 6 30 0 2 Z" className="oc-fill" />
          <path d="M0 -20 V30 M0 -20 Q-6 -40 -16 -48 M0 -20 Q6 -40 16 -48" />
          <circle cx="-30" cy="-18" r="5" className="oc-fill-strong" />
          <circle cx="30" cy="-18" r="5" className="oc-fill-strong" />
        </g>
      )
    case 'miroir':
      return (
        <g>
          <ellipse rx="40" ry="54" />
          <ellipse rx="34" ry="48" opacity="0.6" />
          <path d="M-28 0 Q0 -26 28 0 Q0 26 -28 0 Z" className="oc-fill" />
          <circle r="11" />
          <circle r="5" className="oc-fill-strong" />
        </g>
      )
    case 'anneaux':
      return (
        <g>
          <circle cx="-16" r="30" className="oc-fill" />
          <circle cx="16" r="30" className="oc-fill" />
          <circle cx="-16" r="22" opacity="0.6" />
          <circle cx="16" r="22" opacity="0.6" />
          <path d={rays(8, 36, 44)} transform="translate(0 0)" opacity="0.4" />
        </g>
      )
    case 'roue':
      return (
        <g>
          <circle r="44" />
          <circle r="38" opacity="0.6" />
          <circle r="9" className="oc-fill-strong" />
          <path d={rays(8, 9, 44)} />
          {Array.from({ length: 12 }).map((_, i) => (
            <rect key={i} x="-5" y="-58" width="10" height="14" transform={`rotate(${i * 30})`} className="oc-fill" />
          ))}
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
    case 'berceau':
      return (
        <g>
          <path d="M-46 0 H46 C46 30 24 40 0 40 C-24 40 -46 30 -46 0 Z" className="oc-fill" />
          <path d="M-46 0 C-46 -36 -10 -44 8 -40 C-6 -30 -10 -14 -10 0" className="oc-fill" />
          <path d="M-54 50 Q0 66 54 50" />
          <path d="M-30 40 L-36 52 M30 40 L36 52" />
          <path d={star(5, 10, 4, 30, -36)} className="oc-fill-strong" />
        </g>
      )
    case 'pieces':
      return (
        <g>
          {[40, 30, 20, 10].map((y, i) => (
            <ellipse key={y} cx={-20 + i * 2} cy={y} rx="24" ry="7" className="oc-fill" />
          ))}
          <circle cx="22" cy="-14" r="28" className="oc-fill" />
          <circle cx="22" cy="-14" r="21" />
          <path d={star(5, 12, 5, 22, -14)} className="oc-fill-strong" />
        </g>
      )
    case 'coupes':
      return (
        <g>
          <path d={GOBLET} transform="translate(-20 10) rotate(-16) scale(1.3)" className="oc-fill" />
          <path d={GOBLET} transform="translate(20 10) rotate(16) scale(1.3)" className="oc-fill" />
          <path d={star(4, 9, 3, 0, -50)} className="oc-fill-strong" />
          <path d="M-14 -44 l-8 -8 M14 -44 l8 -8" />
        </g>
      )
    case 'troislunes':
      return (
        <g>
          {[-36, 0, 36].map((x) => (
            <path key={x} d="M4 -18 A18 18 0 1 0 4 18 A14 14 0 1 1 4 -18 Z" transform={`translate(${x} 0)`} className="oc-fill-strong" />
          ))}
          <path d="M-56 34 H56 M-40 44 H40" opacity="0.6" />
        </g>
      )
    case 'bougie':
      return (
        <g>
          <path d={rays(12, 22, 32)} transform="translate(0 -36)" opacity="0.6" />
          <path d="M0 -58 C10 -44 10 -32 0 -24 C-10 -32 -10 -44 0 -58 Z" className="oc-fill-strong" />
          <rect x="-14" y="-18" width="28" height="60" rx="3" className="oc-fill" />
          <path d="M-30 48 H30 M-22 42 H22" />
        </g>
      )
    case 'marteau':
      return (
        <g>
          <g transform="rotate(-30)">
            <rect x="-30" y="-50" width="60" height="20" rx="3" className="oc-fill" />
            <path d="M0 -30 V50" />
          </g>
          <g transform="rotate(30)">
            <path d="M-5 -50 H5 V10 L0 20 L-5 10 Z" className="oc-fill" />
            <rect x="-7" y="10" width="14" height="38" rx="3" />
          </g>
        </g>
      )
    case 'ete':
      return (
        <g>
          <circle cy="-30" r="18" className="oc-fill-strong" />
          <path d={rays(12, 24, 34)} transform="translate(0 -30)" />
          {[-34, -12, 12, 34].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d="M0 56 V10" />
              <ellipse cx="-4" cy="14" rx="3" ry="7" transform="rotate(-20 -4 14)" className="oc-fill" />
              <ellipse cx="4" cy="22" rx="3" ry="7" transform="rotate(20 4 22)" className="oc-fill" />
            </g>
          ))}
        </g>
      )
    case 'sceau':
      return (
        <g>
          <path d={star(24, 46, 40)} className="oc-fill" />
          <circle r="32" />
          <path d="M6 -26 L-12 4 H2 L-8 28 L14 -4 H0 L10 -26 Z" className="oc-fill-strong" />
          <path d="M-20 44 L-30 62 M20 44 L30 62" />
        </g>
      )
    case 'dunes':
      return (
        <g>
          <circle cx="30" cy="-34" r="12" />
          <path d={rays(10, 16, 22)} transform="translate(30 -34)" opacity="0.7" />
          <path d="M-60 10 Q-30 -14 0 10 T60 6" className="oc-fill" />
          <path d="M-60 30 Q-20 10 20 30 T60 24" />
          <path d="M-60 48 Q-30 34 0 48 T60 44" />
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
    case 'cadeau':
      return (
        <g>
          <rect x="-40" y="-6" width="80" height="56" rx="3" className="oc-fill" />
          <rect x="-46" y="-20" width="92" height="16" rx="3" className="oc-fill" />
          <path d="M0 -20 V50 M-40 22 H40" />
          <path d="M0 -20 C-10 -46 -40 -40 -26 -24 Z M0 -20 C10 -46 40 -40 26 -24 Z" className="oc-fill-strong" />
        </g>
      )
    case 'pont':
      return (
        <g>
          <path d="M-60 0 H60 M-60 -8 H60" />
          <path d="M-44 0 V40 M44 0 V40" />
          <path d="M-44 40 A44 36 0 0 1 44 40" className="oc-fill" />
          <path d="M-24 -20 Q-8 -34 0 -22 Q8 -34 24 -20 Q8 -12 0 -16 Q-8 -12 -24 -20 Z" className="oc-fill-strong" />
          <path d="M-60 48 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" opacity="0.7" />
        </g>
      )
    case 'balance':
      return (
        <g>
          <path d="M0 -54 V48 M-24 48 H24 M-46 -36 H46" />
          <circle cy="-56" r="4" className="oc-fill-strong" />
          <path d="M-46 -36 L-58 4 M-46 -36 L-34 4 M46 -36 L34 4 M46 -36 L58 4" opacity="0.7" />
          <path d="M-60 4 H-32 Q-46 20 -60 4 Z" className="oc-fill" />
          <path d="M32 4 H60 Q46 20 32 4 Z" className="oc-fill" />
          <circle cx="-46" cy="-2" r="4" className="oc-fill-strong" />
          <rect x="40" y="-6" width="12" height="8" className="oc-fill-strong" />
        </g>
      )
    case 'lanterne':
      return (
        <g>
          <circle cy="-54" r="6" />
          <path d="M-20 -36 L-12 -48 H12 L20 -36 Z" className="oc-fill" />
          <rect x="-22" y="-36" width="44" height="60" rx="4" className="oc-fill" />
          <path d="M-22 -36 V24 M22 -36 V24 M0 -36 V24" opacity="0.5" />
          <path d="M0 -20 C8 -10 8 0 0 6 C-8 0 -8 -10 0 -20 Z" className="oc-fill-strong" />
          <path d="M-26 24 H26 L20 34 H-20 Z" className="oc-fill" />
          <path d={rays(10, 40, 50)} transform="translate(0 -6)" opacity="0.5" />
        </g>
      )
    case 'serpent':
      return (
        <g>
          <path d="M-40 50 C-60 30 -20 18 0 18 C30 18 50 0 30 -16 C10 -32 -30 -20 -20 -40 C-14 -52 10 -54 22 -46" />
          <path d="M-36 50 C-52 32 -18 24 0 24 C34 24 58 2 34 -20 C12 -38 -24 -24 -14 -42 C-10 -50 8 -52 18 -44" opacity="0.7" />
          <circle cx="24" cy="-48" r="5" className="oc-fill-strong" />
          <path d="M28 -52 L38 -56 M38 -56 L42 -60 M38 -56 L44 -54" />
        </g>
      )
    case 'caducee':
      return (
        <g>
          <path d="M0 -50 V56" />
          <circle cy="-54" r="6" className="oc-fill-strong" />
          <path d="M0 -40 C-20 -50 -44 -52 -56 -40 C-40 -38 -20 -32 0 -32 Z" className="oc-fill" />
          <path d="M0 -40 C20 -50 44 -52 56 -40 C40 -38 20 -32 0 -32 Z" className="oc-fill" />
          <path d="M-14 -24 C14 -16 14 0 0 4 C-14 8 -14 24 0 28 C14 32 14 44 4 50" />
          <path d="M14 -24 C-14 -16 -14 0 0 4 C14 8 14 24 0 28 C-14 32 -14 44 -4 50" />
        </g>
      )
    case 'noisette':
      return (
        <g>
          <path d="M-30 -4 C-34 30 -14 50 0 50 C14 50 34 30 30 -4 Z" className="oc-fill" />
          <path d="M-36 -4 C-36 -30 -16 -40 0 -40 C16 -40 36 -30 36 -4 Z" className="oc-fill-strong" />
          <path d="M0 -40 Q4 -52 12 -56" />
          <path d="M-20 -14 l6 -10 M-6 -14 l4 -12 M8 -14 l4 -10 M20 -14 l2 -8" className="oc-dark-stroke" />
        </g>
      )
    case 'serrure':
      return (
        <g>
          <path d={rays(14, 50, 62)} opacity="0.5" />
          <ellipse rx="34" ry="46" className="oc-fill" />
          <circle cy="-10" r="11" className="oc-dark" />
          <path d="M-7 -4 L-12 26 H12 L7 -4 Z" className="oc-dark" />
          <circle cy="-36" r="3" className="oc-fill-strong" />
          <circle cy="36" r="3" className="oc-fill-strong" />
        </g>
      )
    case 'coeurfendu':
      return (
        <g transform="scale(2)">
          <path d="M-3 14 C-24 -2 -26 -20 -13 -24 C-7 -26 -3 -21 -3 -16 L-7 -6 L-1 2 L-5 10 Z" className="oc-fill" />
          <path d="M3 16 C24 0 26 -18 13 -22 C7 -24 3 -19 3 -14 L-1 -4 L5 4 L1 12 Z" className="oc-fill" transform="translate(4 2)" />
        </g>
      )
    case 'conque':
      return (
        <g>
          <path d="M0 46 L-50 -8 C-44 -40 -20 -52 0 -52 C20 -52 44 -40 50 -8 Z" className="oc-fill" />
          {[-40, -24, -8, 8, 24, 40].map((x) => (
            <path key={x} d={`M0 46 Q${x * 0.6} 0 ${x} -${46 - Math.abs(x) * 0.25}`} opacity="0.75" />
          ))}
          <path d="M-14 46 H14 L8 56 H-8 Z" className="oc-fill-strong" />
        </g>
      )
    case 'trefle':
      return (
        <g>
          {[0, 90, 180, 270].map((a) => (
            <path
              key={a}
              d="M0 0 C-26 -14 -30 -38 -15 -44 C-7 -47 0 -41 0 -33 C0 -41 7 -47 15 -44 C30 -38 26 -14 0 0 Z"
              transform={`rotate(${a + 45})`}
              className="oc-fill"
            />
          ))}
          <circle r="5" className="oc-fill-strong" />
          <path d="M2 4 Q14 30 8 58" />
        </g>
      )
    case 'nuage':
      return (
        <g>
          <path d={CLOUD} transform="translate(0 -10) scale(1.15)" className="oc-fill" />
          <path d="M-30 30 l-6 12 M-10 34 l-6 12 M10 30 l-6 12 M30 34 l-6 12" opacity="0.8" />
        </g>
      )
    case 'registre':
      return (
        <g>
          <rect x="-40" y="-44" width="70" height="90" rx="3" transform="rotate(-8)" className="oc-fill" />
          <rect x="-30" y="-40" width="70" height="90" rx="3" transform="rotate(6)" className="oc-fill" />
          <path d="M-14 -24 H30 M-16 -12 H28 M-18 0 H24 M-20 12 H18" transform="rotate(6)" opacity="0.8" />
          <circle cx="20" cy="34" r="12" className="oc-fill-strong" />
          <path d="M14 44 L10 58 M26 44 L30 58" />
        </g>
      )
    case 'givre':
      return (
        <g>
          {[0, 60, 120].map((a) => (
            <path key={a} d="M0 -56 V56 M0 -40 L-12 -52 M0 -40 L12 -52 M0 40 L-12 52 M0 40 L12 52 M0 -22 L-10 -30 M0 -22 L10 -30 M0 22 L-10 30 M0 22 L10 30" transform={`rotate(${a})`} />
          ))}
          <path d={star(6, 12, 6)} className="oc-fill-strong" />
        </g>
      )
    case 'fleches':
      return (
        <g>
          <path d="M0 -40 V58 M-20 58 H20" />
          <path d="M0 -36 H40 L52 -28 L40 -20 H0 Z" className="oc-fill" />
          <path d="M0 -12 H-40 L-52 -4 L-40 4 H0 Z" className="oc-fill" />
          <path d="M0 12 H36 L48 20 L36 28 H0 Z" className="oc-fill" />
          <circle cy="-46" r="5" className="oc-fill-strong" />
        </g>
      )
    case 'lyre':
      return (
        <g>
          <path d="M-30 -48 C-50 -20 -40 20 -14 40 H14 C40 20 50 -20 30 -48" className="oc-fill" />
          <path d="M-36 -34 H36" />
          <path d="M-14 -34 V40 M-5 -34 V40 M5 -34 V40 M14 -34 V40" opacity="0.8" />
          <path d="M-14 40 H14 L8 54 H-8 Z" className="oc-fill-strong" />
          <circle cx="-30" cy="-50" r="5" className="oc-fill-strong" />
          <circle cx="30" cy="-50" r="5" className="oc-fill-strong" />
        </g>
      )
    case 'justice':
      return (
        <g>
          <path d="M0 -60 L5 -48 V40 H-5 V-48 Z" className="oc-fill" />
          <path d="M-16 40 H16 M0 40 V56" />
          <path d="M-48 -26 H48" />
          <path d="M-48 -26 L-58 8 M-48 -26 L-38 8 M48 -26 L38 8 M48 -26 L58 8" opacity="0.7" />
          <path d="M-60 8 H-36 Q-48 22 -60 8 Z" className="oc-fill" />
          <path d="M36 8 H60 Q48 22 36 8 Z" className="oc-fill" />
        </g>
      )
    case 'demoiselle':
      return <Person kind="femme" age="jeune" />
    case 'jouvenceau':
      return <Person kind="homme" age="jeune" />
    case 'dame':
      return <Person kind="femme" age="adulte" />
    case 'seigneur':
      return <Person kind="homme" age="adulte" />
    case 'questionneuse':
      return <Person kind="femme" age="adulte" self />
    case 'questionneur':
      return <Person kind="homme" age="adulte" self />
    case 'aieule':
      return <Person kind="femme" age="age" />
    case 'aieul':
      return <Person kind="homme" age="age" />
    case 'coupebrisee':
      return (
        <g>
          <path d="M-22 -40 H6 L-2 -20 L8 -6 C2 2 -6 4 -8 4 C-16 2 -22 -14 -22 -40 Z" className="oc-fill" transform="rotate(-10)" />
          <path d="M-8 4 V28 M-20 30 H4" transform="rotate(-10)" />
          <path d="M20 -36 L32 -20 L24 -8 Z" className="oc-fill" />
          <path d="M28 4 L40 12 L30 20 Z" className="oc-fill" />
          <path d="M-40 48 Q-10 36 30 48 Q0 58 -40 48 Z" className="oc-fill-strong" opacity="0.7" />
        </g>
      )
    case 'prairie':
      return (
        <g>
          <path d="M-60 20 Q-20 -10 20 14 T60 4 V50 H-60 Z" className="oc-fill" />
          <path d="M-60 36 Q-10 20 60 34" />
          <path d="M18 14 V-24" />
          <circle cx="18" cy="-34" r="18" className="oc-fill" />
          {[[-40, 30], [-24, 40], [-6, 32], [34, 40], [48, 28]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="3" className="oc-fill-strong" />
          ))}
          <path d="M-46 -40 q8 -6 16 0" opacity="0.7" />
        </g>
      )
    case 'feuille':
      return (
        <g transform="rotate(-12)">
          <path d={star(5, 50, 24, 0, -4)} className="oc-fill" />
          <path d="M0 -4 V58 M0 -4 L-34 -16 M0 -4 L34 -16 M0 -4 L-22 30 M0 -4 L22 30 M0 -4 V-50" />
        </g>
      )
    case 'zenith':
      return (
        <g>
          <circle cy="-36" r="16" className="oc-fill-strong" />
          <path d={rays(12, 22, 32)} transform="translate(0 -36)" />
          <path d="M-60 52 L-18 -6 L0 14 L18 -10 L60 52 Z" className="oc-fill" />
          <path d="M-60 52 H60" />
        </g>
      )
    case 'oeilnuit':
      return (
        <g>
          {[-26, 26].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d="M-20 0 Q0 -22 20 0 Q0 22 -20 0 Z" className="oc-fill-strong" />
              <ellipse rx="3.5" ry="14" className="oc-dark" />
            </g>
          ))}
          <path d="M-56 -30 Q-30 -44 -8 -30 M8 -30 Q30 -44 56 -30" opacity="0.6" />
          <path d={star(4, 6, 2, 0, 40)} className="oc-fill-strong" />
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
    case 'ailenoire':
      return (
        <g>
          <circle cy="-6" r="40" className="oc-fill" />
          <path d="M0 0 C-10 -14 -30 -24 -58 -18 C-50 -8 -50 4 -44 14 C-36 6 -26 8 -22 16 C-16 8 -8 8 0 14 C8 8 16 8 22 16 C26 8 36 6 44 14 C50 4 50 -8 58 -18 C30 -24 10 -14 0 0 Z" className="oc-dark" />
          <path d="M0 0 C-10 -14 -30 -24 -58 -18 C-50 -8 -50 4 -44 14 C-36 6 -26 8 -22 16 C-16 8 -8 8 0 14 C8 8 16 8 22 16 C26 8 36 6 44 14 C50 4 50 -8 58 -18 C30 -24 10 -14 0 0 Z" />
          <path d="M-4 -4 L-6 -12 M4 -4 L6 -12" />
        </g>
      )
    case 'olivier':
      return (
        <g transform="rotate(-30)">
          <path d="M0 58 C0 20 -2 -20 0 -58" />
          {[-44, -26, -8, 10, 28].map((y, i) => (
            <g key={y}>
              <ellipse cx="-14" cy={y} rx="6" ry="15" transform={`rotate(-50 -14 ${y})`} className="oc-fill" />
              <ellipse cx="14" cy={y + 9} rx="6" ry="15" transform={`rotate(50 14 ${y + 9})`} className="oc-fill" />
              {i % 2 === 0 && <circle cx="8" cy={y - 4} r="4" className="oc-fill-strong" />}
            </g>
          ))}
        </g>
      )
    case 'plume':
      return (
        <g>
          <path d="M-36 50 C-20 10 10 -30 46 -58 C40 -20 20 20 -36 50 Z" className="oc-fill" />
          <path d="M-36 50 C-10 10 20 -26 46 -58" />
          <path d="M-36 50 L-46 60" />
          <path d="M-60 58 Q-20 50 20 58 T60 56" opacity="0.6" />
        </g>
      )
    default:
      return <path d={star(8, 40, 16)} />
  }
}

const BACKGROUNDS = {
  ciel: ['#0A1630', '#1B3260', '#2C3F70'],
  terre: ['#3A1C14', '#6E3523', '#8E4A2E'],
  saison: ['#14281E', '#2F4A2A', '#5A6A2E'],
  personnage: ['#24132E', '#43264F', '#5E3A5C'],
}

export function OracleCardFace({ card }) {
  const kind = card.person ? 'personnage' : card.season ? 'saison' : card.realm
  const [c1, c2, c3] = BACKGROUNDS[kind]
  const gid = `oc-bg-${card.id}`
  const label = card.person
    ? '✦ PERSONNAGE ✦'
    : card.season
      ? `❀ ${card.season.short.toUpperCase()} ❀`
      : card.realm === 'ciel'
        ? '☽ CIEL ☽'
        : '◆ TERRE ◆'
  const nameSize = card.name.length > 18 ? 11.5 : 14
  return (
    <svg viewBox="0 0 240 380" className="oc-card-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={card.name}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="58%" stopColor={c2} />
          <stop offset="100%" stopColor={c3} />
        </linearGradient>
        <radialGradient id={`${gid}-glow`} cx="50%" cy="44%" r="46%">
          <stop offset="0%" stopColor="#F2D38C" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#F2D38C" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="240" height="380" rx="16" fill={`url(#${gid})`} />
      <rect width="240" height="380" rx="16" fill={`url(#${gid}-glow)`} />
      <rect x="9" y="9" width="222" height="362" rx="11" fill="none" stroke="#D9B061" strokeWidth="1.3" />
      <rect x="16" y="16" width="208" height="348" rx="8" fill="none" stroke="#D9B061" strokeWidth="0.6" strokeDasharray="2 3" opacity="0.6" />

      <text x="120" y="46" textAnchor="middle" className="oc-numeral">
        {toRoman(card.n)}
      </text>
      <path d="M86 56 H154" stroke="#D9B061" strokeWidth="0.8" opacity="0.6" />

      <circle cx="120" cy="172" r="80" fill="none" stroke="#D9B061" strokeWidth="0.8" opacity="0.45" />
      <circle cx="120" cy="172" r="86" fill="none" stroke="#D9B061" strokeWidth="0.5" strokeDasharray="1 4" opacity="0.6" />
      <g transform="translate(120 172)" className="oc-glyph">
        <Glyph id={card.glyph || card.id} />
      </g>

      <text x="120" y="282" textAnchor="middle" className="oc-realm">
        {label}
      </text>

      <path d="M24 302 H216 L224 322 L216 342 H24 L16 322 Z" fill="rgba(9,19,36,0.55)" stroke="#D9B061" strokeWidth="1" />
      <text x="120" y="327" textAnchor="middle" className="oc-name" style={{ fontSize: nameSize }}>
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
