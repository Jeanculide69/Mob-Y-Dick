// Illustrations SVG d'art originales — Collection "Terre & Ciel"
// Style gravure ésotérique & dorure à chaud (bleu nuit, terracotta, or antique)

export function CardBackArt() {
  return (
    <svg
      viewBox="0 0 360 560"
      className="tc-card-svg"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tcBackBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0C172B" />
          <stop offset="46%" stopColor="#182842" />
          <stop offset="54%" stopColor="#2B2120" />
          <stop offset="100%" stopColor="#3B1F17" />
        </linearGradient>
        <radialGradient id="tcBackGlow" cx="50%" cy="50%" r="52%">
          <stop offset="0%" stopColor="#E6C27A" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#C88A4B" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0C172B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tcGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F7E4B4" />
          <stop offset="45%" stopColor="#D8AF63" />
          <stop offset="100%" stopColor="#9C7134" />
        </linearGradient>
        <linearGradient id="tcGoldV" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F6E2B0" />
          <stop offset="50%" stopColor="#D7AE62" />
          <stop offset="100%" stopColor="#A97442" />
        </linearGradient>
      </defs>

      {/* Fond dégradé Ciel -> Terre */}
      <rect width="360" height="560" rx="22" fill="url(#tcBackBg)" />
      <rect width="360" height="560" rx="22" fill="url(#tcBackGlow)" />

      {/* Double cadre filigrane doré */}
      <rect
        x="14"
        y="14"
        width="332"
        height="532"
        rx="16"
        fill="none"
        stroke="url(#tcGold)"
        strokeWidth="1.5"
        opacity="0.88"
      />
      <rect
        x="24"
        y="24"
        width="312"
        height="512"
        rx="11"
        fill="none"
        stroke="url(#tcGold)"
        strokeWidth="0.75"
        strokeDasharray="3 4"
        opacity="0.55"
      />

      {/* Coins ornementaux */}
      {[
        [24, 24, 0],
        [336, 24, 90],
        [336, 536, 180],
        [24, 536, 270],
      ].map(([cx, cy, rot], idx) => (
        <g key={idx} transform={`translate(${cx},${cy}) rotate(${rot})`}>
          <path
            d="M 0 26 L 0 0 L 26 0"
            fill="none"
            stroke="url(#tcGold)"
            strokeWidth="1.6"
          />
          <circle cx="8" cy="8" r="2.2" fill="#F2D99B" />
          <path
            d="M 4 18 Q 14 14 18 4"
            fill="none"
            stroke="url(#tcGold)"
            strokeWidth="0.9"
            opacity="0.7"
          />
        </g>
      ))}

      {/* Moitié supérieure : Ciel étoilé & rayons solaires */}
      <g opacity="0.85">
        {Array.from({ length: 16 }).map((_, i) => {
          const angle = (i * 360) / 16
          return (
            <line
              key={i}
              x1="180"
              y1="146"
              x2="180"
              y2={i % 2 === 0 ? '68' : '92'}
              stroke="url(#tcGoldV)"
              strokeWidth={i % 2 === 0 ? '1.1' : '0.7'}
              opacity={i % 2 === 0 ? '0.65' : '0.35'}
              transform={`rotate(${angle} 180 146)`}
            />
          )
        })}
        <circle cx="180" cy="146" r="30" fill="#0F1D34" stroke="url(#tcGold)" strokeWidth="1.4" />
        <circle cx="180" cy="146" r="21" fill="none" stroke="url(#tcGold)" strokeWidth="0.8" opacity="0.7" />
        <circle cx="180" cy="146" r="10" fill="url(#tcGold)" opacity="0.9" />
      </g>

      {/* Constellations fines dans le ciel */}
      <g fill="#F6E3B4" opacity="0.8">
        <circle cx="66" cy="78" r="1.6" />
        <circle cx="94" cy="60" r="1.2" />
        <circle cx="112" cy="96" r="1.5" />
        <circle cx="288" cy="82" r="1.7" />
        <circle cx="262" cy="62" r="1.1" />
        <circle cx="250" cy="102" r="1.4" />
        <circle cx="72" cy="190" r="1.2" />
        <circle cx="290" cy="186" r="1.3" />
        <path
          d="M 66 78 L 94 60 L 112 96 M 288 82 L 262 62 L 250 102"
          fill="none"
          stroke="#E5C37C"
          strokeWidth="0.45"
          opacity="0.4"
        />
      </g>

      {/* Ligne d'horizon & Astrolabe central */}
      <line x1="36" y1="280" x2="324" y2="280" stroke="url(#tcGold)" strokeWidth="0.9" opacity="0.55" />
      <circle cx="180" cy="280" r="68" fill="none" stroke="url(#tcGold)" strokeWidth="1.2" opacity="0.75" />
      <circle cx="180" cy="280" r="56" fill="none" stroke="url(#tcGold)" strokeWidth="0.7" strokeDasharray="2 5" opacity="0.6" />
      <polygon
        points="180,222 192,268 238,280 192,292 180,338 168,292 122,280 168,268"
        fill="#152033"
        fillOpacity="0.7"
        stroke="url(#tcGold)"
        strokeWidth="1.1"
      />
      <circle cx="180" cy="280" r="11" fill="url(#tcGold)" />
      <circle cx="180" cy="280" r="5" fill="#141C2B" />

      {/* Moitié inférieure : Terre, Montagnes, Lune & Racines */}
      <g opacity="0.88">
        {/* Croissant de lune inversé en miroir */}
        <path
          d="M 180 388 A 28 28 0 1 0 180 444 A 22 22 0 1 1 180 388 Z"
          fill="url(#tcGold)"
          transform="rotate(-90 180 416)"
        />
        {/* Chaîne de montagnes gravée */}
        <path
          d="M 46 462 L 106 392 L 154 440 L 180 408 L 210 442 L 258 394 L 314 462"
          fill="none"
          stroke="url(#tcGold)"
          strokeWidth="1.2"
          opacity="0.72"
        />
        <path
          d="M 64 462 L 106 412 L 142 462 M 218 462 L 258 414 L 296 462"
          fill="none"
          stroke="url(#tcGold)"
          strokeWidth="0.65"
          opacity="0.4"
        />
        {/* Racines symétriques */}
        <path
          d="M 180 462 C 178 486, 152 492, 134 504 M 180 462 C 182 486, 208 492, 226 504 M 180 462 L 180 512"
          fill="none"
          stroke="url(#tcGold)"
          strokeWidth="1"
          opacity="0.65"
        />
      </g>

      {/* Cartouches typographiques haut & bas */}
      <text
        x="180"
        y="50"
        textAnchor="middle"
        fill="#F2D99B"
        fontSize="11"
        letterSpacing="6"
        fontFamily="Cinzel, Georgia, serif"
        opacity="0.82"
      >
        CIEL
      </text>
      <text
        x="180"
        y="520"
        textAnchor="middle"
        fill="#E9B886"
        fontSize="11"
        letterSpacing="6"
        fontFamily="Cinzel, Georgia, serif"
        opacity="0.82"
      >
        TERRE
      </text>
    </svg>
  )
}

export function CardOuiArt() {
  return (
    <svg
      viewBox="0 0 360 560"
      className="tc-card-svg"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ouiBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0C203D" />
          <stop offset="48%" stopColor="#1B3C63" />
          <stop offset="82%" stopColor="#3B4F66" />
          <stop offset="100%" stopColor="#1D2B42" />
        </linearGradient>
        <radialGradient id="ouiSunHalo" cx="50%" cy="38%" r="48%">
          <stop offset="0%" stopColor="#FFF2C6" stopOpacity="0.92" />
          <stop offset="28%" stopColor="#F2C265" stopOpacity="0.48" />
          <stop offset="65%" stopColor="#D69445" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#0C203D" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ouiGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF3CE" />
          <stop offset="50%" stopColor="#E5BC68" />
          <stop offset="100%" stopColor="#B58234" />
        </linearGradient>
        <linearGradient id="ouiRay" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF5D6" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#E5BC68" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Fond céleste lumineux */}
      <rect width="360" height="560" rx="22" fill="url(#ouiBg)" />
      <rect width="360" height="560" rx="22" fill="url(#ouiSunHalo)" />

      {/* Arche gothique / céleste dorée */}
      <rect
        x="14"
        y="14"
        width="332"
        height="532"
        rx="16"
        fill="none"
        stroke="url(#ouiGold)"
        strokeWidth="1.8"
      />
      <path
        d="M 32 456 L 32 162 A 148 148 0 0 1 328 162 L 328 456 Z"
        fill="none"
        stroke="url(#ouiGold)"
        strokeWidth="1.1"
        opacity="0.8"
      />
      <path
        d="M 42 448 L 42 164 A 138 138 0 0 1 318 164 L 318 448 Z"
        fill="none"
        stroke="url(#ouiGold)"
        strokeWidth="0.6"
        strokeDasharray="3 5"
        opacity="0.5"
      />

      {/* Numéro d'arcane */}
      <text
        x="180"
        y="46"
        textAnchor="middle"
        fill="#F8E2A8"
        fontSize="11"
        letterSpacing="5"
        fontFamily="Cinzel, Georgia, serif"
        opacity="0.9"
      >
        I · LE CIEL
      </text>

      {/* Grand Soleil gravé rayonnant */}
      <g transform="translate(180, 214)">
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i * 360) / 24
          const isLong = i % 2 === 0
          return (
            <polygon
              key={i}
              points={isLong ? '0,-134 4,-66 -4,-66' : '0,-102 2.2,-66 -2.2,-66'}
              fill="url(#ouiRay)"
              opacity={isLong ? '0.88' : '0.52'}
              transform={`rotate(${angle})`}
            />
          )
        })}

        {/* Anneaux orbitaux */}
        <circle cx="0" cy="0" r="88" fill="none" stroke="url(#ouiGold)" strokeWidth="0.8" opacity="0.55" />
        <circle cx="0" cy="0" r="64" fill="#132B4D" fillOpacity="0.55" stroke="url(#ouiGold)" strokeWidth="1.5" />
        <circle cx="0" cy="0" r="52" fill="url(#ouiGold)" />
        <circle cx="0" cy="0" r="41" fill="none" stroke="#FFF8E2" strokeWidth="1" opacity="0.65" />

        {/* Étoile intérieure à 8 branches */}
        <polygon
          points="0,-34 7,-9 34,0 7,9 0,34 -7,9 -34,0 -7,-9"
          fill="#FFF7DF"
          opacity="0.9"
        />
        <circle cx="0" cy="0" r="7" fill="#D59A42" />
      </g>

      {/* Nuées célestes stylisées */}
      <g fill="none" stroke="url(#ouiGold)" strokeWidth="1.1" opacity="0.72">
        <path d="M 46 340 Q 84 322 118 338 Q 148 326 180 342 Q 212 326 242 338 Q 276 322 314 340" />
        <path d="M 62 358 Q 116 344 180 360 Q 244 344 298 358" opacity="0.55" />
      </g>

      {/* Oiseaux en plein essor (symbole d'élan & ouverture) */}
      <g fill="none" stroke="#FFF2CC" strokeWidth="1.6" strokeLinecap="round" opacity="0.9">
        <path d="M 114 316 Q 124 306 132 316 Q 140 306 150 316" />
        <path d="M 214 300 Q 222 292 229 300 Q 236 292 244 300" />
        <path d="M 164 388 Q 172 380 180 388 Q 188 380 196 388" />
      </g>

      {/* Étoiles scintillantes */}
      {[
        [72, 118, 4.5],
        [288, 124, 4.5],
        [64, 246, 3.2],
        [296, 250, 3.2],
        [98, 404, 3.8],
        [262, 404, 3.8],
      ].map(([x, y, r], i) => (
        <path
          key={i}
          d={`M ${x} ${y - r * 2} Q ${x} ${y} ${x + r * 2} ${y} Q ${x} ${y} ${x} ${y + r * 2} Q ${x} ${y} ${x - r * 2} ${y} Q ${x} ${y} ${x} ${y - r * 2} Z`}
          fill="#FFF3CE"
          opacity="0.88"
        />
      ))}

      {/* Cartouche de verdict : OUI */}
      <rect
        x="48"
        y="464"
        width="264"
        height="62"
        rx="10"
        fill="#0A1930"
        fillOpacity="0.82"
        stroke="url(#ouiGold)"
        strokeWidth="1.2"
      />
      <text
        x="180"
        y="500"
        textAnchor="middle"
        fill="#FFF3CE"
        fontSize="30"
        fontWeight="700"
        letterSpacing="10"
        fontFamily="Cinzel, Georgia, serif"
      >
        OUI
      </text>
      <text
        x="180"
        y="518"
        textAnchor="middle"
        fill="#E5BC68"
        fontSize="9.5"
        letterSpacing="3.5"
        fontFamily="Inter, sans-serif"
        opacity="0.9"
      >
        LE CIEL S&apos;OUVRE
      </text>
    </svg>
  )
}

export function CardMediteArt() {
  return (
    <svg
      viewBox="0 0 360 560"
      className="tc-card-svg"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="medBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B1A26" />
          <stop offset="38%" stopColor="#35211D" />
          <stop offset="72%" stopColor="#5C2E20" />
          <stop offset="100%" stopColor="#261714" />
        </linearGradient>
        <radialGradient id="medGlow" cx="50%" cy="36%" r="52%">
          <stop offset="0%" stopColor="#F0B87A" stopOpacity="0.45" />
          <stop offset="45%" stopColor="#C46B43" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#1B1A26" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="medBronze" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F8E2BC" />
          <stop offset="45%" stopColor="#DDA268" />
          <stop offset="100%" stopColor="#A65E38" />
        </linearGradient>
        <linearGradient id="medMountain" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4A271E" />
          <stop offset="100%" stopColor="#1D1210" />
        </linearGradient>
      </defs>

      {/* Fond minéral terracotta & nuit d'argile */}
      <rect width="360" height="560" rx="22" fill="url(#medBg)" />
      <rect width="360" height="560" rx="22" fill="url(#medGlow)" />

      {/* Double cadre & arche de sanctuaire */}
      <rect
        x="14"
        y="14"
        width="332"
        height="532"
        rx="16"
        fill="none"
        stroke="url(#medBronze)"
        strokeWidth="1.8"
      />
      <path
        d="M 32 456 L 32 162 A 148 148 0 0 1 328 162 L 328 456 Z"
        fill="none"
        stroke="url(#medBronze)"
        strokeWidth="1.1"
        opacity="0.8"
      />
      <path
        d="M 42 448 L 42 164 A 138 138 0 0 1 318 164 L 318 448 Z"
        fill="none"
        stroke="url(#medBronze)"
        strokeWidth="0.6"
        strokeDasharray="3 5"
        opacity="0.48"
      />

      {/* Numéro d'arcane */}
      <text
        x="180"
        y="46"
        textAnchor="middle"
        fill="#F4D3A4"
        fontSize="11"
        letterSpacing="5"
        fontFamily="Cinzel, Georgia, serif"
        opacity="0.9"
      >
        II · LA TERRE
      </text>

      {/* Phases de lune & croissant principal */}
      <g transform="translate(180, 178)">
        <circle cx="0" cy="0" r="82" fill="none" stroke="url(#medBronze)" strokeWidth="0.8" strokeDasharray="2 6" opacity="0.55" />
        <circle cx="0" cy="0" r="60" fill="#231618" fillOpacity="0.58" stroke="url(#medBronze)" strokeWidth="1.2" opacity="0.85" />
        {/* Croissant de lune sculpté */}
        <path
          d="M 14 -40 A 42 42 0 1 0 14 40 A 32 32 0 1 1 14 -40 Z"
          fill="url(#medBronze)"
          transform="rotate(-18)"
        />
        {/* Petite étoile guide dans le creux de la lune */}
        <path
          d="M 18 -14 Q 18 -2 30 -2 Q 18 -2 18 10 Q 18 -2 6 -2 Q 18 -2 18 -14 Z"
          fill="#FCEAD0"
        />
        {/* Petites phases lunaires latérales */}
        <circle cx="-94" cy="0" r="6" fill="none" stroke="url(#medBronze)" strokeWidth="1" opacity="0.7" />
        <circle cx="94" cy="0" r="6" fill="url(#medBronze)" opacity="0.7" />
      </g>

      {/* Montagnes sacrées & strates minérales */}
      <path
        d="M 42 356 L 104 282 L 146 322 L 180 266 L 216 322 L 258 284 L 318 356 L 318 448 L 42 448 Z"
        fill="url(#medMountain)"
        opacity="0.88"
      />
      <path
        d="M 42 356 L 104 282 L 146 322 L 180 266 L 216 322 L 258 284 L 318 356"
        fill="none"
        stroke="url(#medBronze)"
        strokeWidth="1.4"
      />
      <path
        d="M 180 266 L 180 356 M 104 282 L 116 356 M 258 284 L 244 356"
        fill="none"
        stroke="url(#medBronze)"
        strokeWidth="0.65"
        opacity="0.45"
      />

      {/* Ligne de sol & arbre / racines profondes */}
      <line x1="50" y1="358" x2="310" y2="358" stroke="url(#medBronze)" strokeWidth="1" opacity="0.75" />

      <g fill="none" stroke="url(#medBronze)" strokeLinecap="round">
        {/* Racines d'ancrage */}
        <path d="M 180 358 L 180 434" strokeWidth="1.6" />
        <path d="M 180 370 C 166 388, 134 394, 108 424" strokeWidth="1.2" opacity="0.85" />
        <path d="M 180 370 C 194 388, 226 394, 252 424" strokeWidth="1.2" opacity="0.85" />
        <path d="M 180 388 C 162 406, 150 422, 142 438" strokeWidth="0.9" opacity="0.65" />
        <path d="M 180 388 C 198 406, 210 422, 218 438" strokeWidth="0.9" opacity="0.65" />
        <path d="M 136 398 C 120 400, 104 396, 86 406" strokeWidth="0.8" opacity="0.5" />
        <path d="M 224 398 C 240 400, 256 396, 274 406" strokeWidth="0.8" opacity="0.5" />
      </g>

      {/* Points de lumière terrestre (braises / graines) */}
      <g fill="#F8DDB4" opacity="0.85">
        <circle cx="108" cy="424" r="2.2" />
        <circle cx="252" cy="424" r="2.2" />
        <circle cx="180" cy="436" r="2.6" />
        <circle cx="76" cy="116" r="1.8" />
        <circle cx="284" cy="122" r="1.8" />
        <circle cx="118" cy="96" r="1.3" />
        <circle cx="244" cy="94" r="1.3" />
      </g>

      {/* Cartouche de verdict : MÉDITE */}
      <rect
        x="48"
        y="464"
        width="264"
        height="62"
        rx="10"
        fill="#1F1210"
        fillOpacity="0.86"
        stroke="url(#medBronze)"
        strokeWidth="1.2"
      />
      <text
        x="180"
        y="500"
        textAnchor="middle"
        fill="#FCEAD0"
        fontSize="27"
        fontWeight="700"
        letterSpacing="7"
        fontFamily="Cinzel, Georgia, serif"
      >
        MÉDITE
      </text>
      <text
        x="180"
        y="518"
        textAnchor="middle"
        fill="#E1A66E"
        fontSize="9.5"
        letterSpacing="3.5"
        fontFamily="Inter, sans-serif"
        opacity="0.9"
      >
        LA TERRE MURMURE
      </text>
    </svg>
  )
}
