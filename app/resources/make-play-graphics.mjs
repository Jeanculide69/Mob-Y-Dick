// Prépare les visuels finaux pour la fiche Google Play :
// 1) Recadre les 4 captures 1080x2400 -> 1080x2080 (ratio 1.926:1 < 2:1 exigé par Google Play,
//    sans la barre d'état Android 12:13 ni la barre de navigation).
// 2) Génère l'image de présentation 1024x500 (`play-feature-1024x500.png`) dans la charte Terre & Ciel.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const here = path.dirname(fileURLToPath(import.meta.url))
const srcDir = path.join(here, 'screenshots')
const outDir = path.join(here, 'screenshots-play')
fs.mkdirSync(outDir, { recursive: true })

async function buildScreenshots() {
  // 1-accueil.png : enlève la barre d'état (115px) et s'arrête proprement sur la 2e carte
  await sharp(path.join(srcDir, '1-accueil.png'))
    .extract({ left: 0, top: 115, width: 1080, height: 2080 })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, '1-accueil.png'))

  // 2-jour.png : la carte + le texte "LE SCEAU ... bien." vont de y=120 à y=2340 (2220px).
  // On extrait la zone utile (1080x2220) puis on l'intègre plein cadre sans rien couper
  // sur un fond assorti 1080x2080 (fit: contain à ~94% de largeur + bords fondus).
  const jourCrop = await sharp(path.join(srcDir, '2-jour.png'))
    .extract({ left: 0, top: 120, width: 1080, height: 2225 })
    .resize({ height: 2040, fit: 'inside' })
    .toBuffer()
  const jourMeta = await sharp(jourCrop).metadata()
  const jourBg = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="2080">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#091529"/>
          <stop offset="55%" stop-color="#14233C"/>
          <stop offset="100%" stop-color="#281611"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="2080" fill="url(#g)"/>
    </svg>`)
  await sharp(jourBg)
    .composite([{
      input: jourCrop,
      left: Math.round((1080 - (jourMeta.width || 990)) / 2),
      top: 20,
    }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, '2-jour.png'))

  // 3-croix.png : enlève la barre d'état (115px) et s'arrête proprement sous la 5e rangée complète
  await sharp(path.join(srcDir, '3-croix.png'))
    .extract({ left: 0, top: 115, width: 1080, height: 1935 })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, '3-croix.png'))

  // 4-lecture.png : enlève la barre d'état (115px) et coupe proprement sous le paragraphe d'intro
  await sharp(path.join(srcDir, '4-lecture.png'))
    .extract({ left: 0, top: 115, width: 1080, height: 2080 })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, '4-lecture.png'))

  console.log('✓ 4 captures recadrées en 1080×2080 (ratio 1.926:1) dans app/resources/screenshots-play/')
}

async function buildFeatureGraphic() {
  const stars = [
    [68, 52, 2.2, 0.85], [142, 92, 1.4, 0.6], [230, 44, 1.8, 0.75],
    [355, 62, 1.3, 0.55], [478, 38, 2.0, 0.8], [585, 76, 1.5, 0.65],
    [690, 46, 1.7, 0.75], [820, 56, 2.1, 0.8], [944, 72, 1.6, 0.7],
    [98, 412, 1.5, 0.5], [270, 448, 1.8, 0.6], [520, 456, 1.4, 0.55],
    [665, 430, 1.9, 0.65], [968, 396, 1.5, 0.55],
  ]
    .map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FBE6AD" opacity="${o}"/>`)
    .join('\n')

  const svg = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.15" y2="1">
      <stop offset="0%" stop-color="#081226"/>
      <stop offset="48%" stop-color="#142544"/>
      <stop offset="78%" stop-color="#35211C"/>
      <stop offset="100%" stop-color="#4B2518"/>
    </linearGradient>
    <radialGradient id="horizonGlow" cx="42%" cy="54%" r="54%">
      <stop offset="0%" stop-color="#F2D082" stop-opacity="0.28"/>
      <stop offset="52%" stop-color="#C97E49" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#081226" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cardHalo" cx="80%" cy="52%" r="32%">
      <stop offset="0%" stop-color="#F6D88C" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#081226" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF0C4"/>
      <stop offset="48%" stop-color="#E2B968"/>
      <stop offset="100%" stop-color="#A87439"/>
    </linearGradient>
    <linearGradient id="cardSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0E1E3C"/>
      <stop offset="100%" stop-color="#1D335B"/>
    </linearGradient>
    <linearGradient id="cardEarth" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3F2118"/>
      <stop offset="100%" stop-color="#22130F"/>
    </linearGradient>
    <linearGradient id="cardSplit" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0E1D38"/>
      <stop offset="50%" stop-color="#172A4B"/>
      <stop offset="51%" stop-color="#3D2219"/>
      <stop offset="100%" stop-color="#291611"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#040812" flood-opacity="0.65"/>
    </filter>
  </defs>

  <!-- Fond Terre & Ciel -->
  <rect width="1024" height="500" fill="url(#bg)"/>
  <rect width="1024" height="500" fill="url(#horizonGlow)"/>
  <rect width="1024" height="500" fill="url(#cardHalo)"/>

  <!-- Double cadre fin doré -->
  <rect x="20" y="20" width="984" height="460" rx="22" fill="none" stroke="url(#gold)" stroke-width="1.3" opacity="0.45"/>
  <rect x="30" y="30" width="964" height="440" rx="16" fill="none" stroke="url(#gold)" stroke-width="0.6" stroke-dasharray="3 6" opacity="0.32"/>

  <!-- Étoiles -->
  ${stars}

  <!-- Médaillon Lune & Étoile (rappel exact de l'icône Play Store) -->
  <g transform="translate(126, 248)">
    <circle cx="0" cy="0" r="74" fill="#0B162D" fill-opacity="0.55" stroke="url(#gold)" stroke-width="2.6" opacity="0.9"/>
    <circle cx="0" cy="0" r="64" fill="none" stroke="url(#gold)" stroke-width="1" stroke-dasharray="2 7" opacity="0.72"/>
    <path d="M 13 -49 A 51 51 0 1 0 13 49 A 40 40 0 1 1 13 -49 Z" fill="url(#gold)"/>
    <path d="M 31 -21 L 36 -8 L 49 -7 L 39 2 L 43 14 L 31 6 L 19 14 L 23 2 L 13 -7 L 26 -8 Z" fill="#FFF0C4"/>
    <circle cx="42" cy="28" r="2.6" fill="#FFF0C4"/>
    <circle cx="23" cy="38" r="1.9" fill="#FFF0C4" opacity="0.8"/>
  </g>

  <!-- Bloc typographique central -->
  <g transform="translate(230, 0)">
    <!-- Pastille haute -->
    <rect x="0" y="122" width="286" height="32" rx="16" fill="#0D1930" fill-opacity="0.72" stroke="url(#gold)" stroke-width="1" opacity="0.85"/>
    <text x="143" y="143" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="13" letter-spacing="3.2" fill="#FBE6AD">L’ORACLE TERRE &amp; CIEL</text>

    <!-- Titre principal -->
    <text x="0" y="218" font-family="Georgia, 'Times New Roman', serif" font-size="48" font-weight="700" letter-spacing="3" fill="url(#gold)">LES CARTES</text>
    <text x="0" y="272" font-family="Georgia, 'Times New Roman', serif" font-size="48" font-weight="700" letter-spacing="3" fill="url(#gold)">DE MARC</text>

    <!-- Sous-titre poétique -->
    <text x="2" y="320" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="19.5" fill="#F6EEE1" opacity="0.92">61 cartes illustrées à l’or fin · Tirage en croix</text>

    <!-- Ligne séparatrice + points forts -->
    <line x1="2" y1="346" x2="365" y2="346" stroke="url(#gold)" stroke-width="1" opacity="0.45"/>
    <text x="2" y="378" font-family="Segoe UI, Arial, sans-serif" font-size="13.5" letter-spacing="1.6" fill="#E8C77F">CARTE DU JOUR  ·  CROIX DES 5 TAS  ·  OUI / MÉDITE</text>
  </g>

  <!-- Éventail de 3 cartes dorées à droite -->
  <g transform="translate(832, 256)" filter="url(#shadow)">
    <!-- Carte gauche (Terre) -->
    <g transform="translate(-48, 16) rotate(-14)">
      <rect x="-68" y="-108" width="136" height="216" rx="14" fill="url(#cardEarth)" stroke="url(#gold)" stroke-width="2"/>
      <rect x="-58" y="-98" width="116" height="196" rx="9" fill="none" stroke="url(#gold)" stroke-width="0.8" opacity="0.6"/>
      <text x="0" y="-72" text-anchor="middle" font-family="Georgia, serif" font-size="13" letter-spacing="3" fill="#F2D68F">II</text>
      <circle cx="0" cy="-4" r="32" fill="none" stroke="url(#gold)" stroke-width="1.4" opacity="0.8"/>
      <path d="M 8 -24 A 22 22 0 1 0 8 16 A 17 17 0 1 1 8 -24 Z" fill="url(#gold)"/>
      <text x="0" y="80" text-anchor="middle" font-family="Georgia, serif" font-size="10.5" letter-spacing="3" fill="#E8C77F">TERRE</text>
    </g>

    <!-- Carte droite (Ciel) -->
    <g transform="translate(50, 14) rotate(13)">
      <rect x="-68" y="-108" width="136" height="216" rx="14" fill="url(#cardSky)" stroke="url(#gold)" stroke-width="2"/>
      <rect x="-58" y="-98" width="116" height="196" rx="9" fill="none" stroke="url(#gold)" stroke-width="0.8" opacity="0.6"/>
      <text x="0" y="-72" text-anchor="middle" font-family="Georgia, serif" font-size="13" letter-spacing="3" fill="#F2D68F">XVII</text>
      <polygon points="0,-38 7,-9 34,0 7,9 0,38 -7,9 -34,0 -7,-9" fill="none" stroke="url(#gold)" stroke-width="1.7"/>
      <circle cx="0" cy="0" r="5.5" fill="#FBE6AD"/>
      <text x="0" y="80" text-anchor="middle" font-family="Georgia, serif" font-size="10.5" letter-spacing="3" fill="#F2D68F">L’ÉTOILE</text>
    </g>

    <!-- Carte centrale au premier plan (Dos Terre & Ciel) -->
    <g transform="translate(0, -6)">
      <rect x="-74" y="-118" width="148" height="236" rx="15" fill="url(#cardSplit)" stroke="url(#gold)" stroke-width="2.4"/>
      <rect x="-64" y="-108" width="128" height="216" rx="10" fill="none" stroke="url(#gold)" stroke-width="0.9" stroke-dasharray="3 4" opacity="0.65"/>
      <!-- 16 rayons gravés (rappel exact du dos des cartes de l'appli) -->
      <g stroke="url(#gold)" stroke-width="1.25" opacity="0.88">
        ${Array.from({ length: 16 }, (_, i) => {
          const a = (i * 22.5 * Math.PI) / 180
          const r1 = 36
          const r2 = i % 2 === 0 ? 54 : 47
          return `<line x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(Math.sin(a) * r1).toFixed(1)}" x2="${(Math.cos(a) * r2).toFixed(1)}" y2="${(Math.sin(a) * r2).toFixed(1)}"/>`
        }).join('')}
      </g>
      <circle cx="0" cy="0" r="32" fill="none" stroke="url(#gold)" stroke-width="1.8"/>
      <circle cx="0" cy="0" r="23" fill="none" stroke="url(#gold)" stroke-width="1.1" opacity="0.8"/>
      <line x1="-23" y1="0" x2="23" y2="0" stroke="url(#gold)" stroke-width="1.5"/>
      <polygon points="0,16 -10,3 10,3" fill="none" stroke="url(#gold)" stroke-width="1.35"/>
      <path d="M -13 -4 A 13 13 0 0 1 13 -4" fill="none" stroke="url(#gold)" stroke-width="1.5"/>
      <text x="0" y="92" text-anchor="middle" font-family="Georgia, serif" font-size="10.5" letter-spacing="3.5" fill="#FBE6AD">TERRE &amp; CIEL</text>
    </g>
  </g>
</svg>
`)

  await sharp(svg)
    .png({ compressionLevel: 9 })
    .toFile(path.join(here, 'play-feature-1024x500.png'))

  console.log('✓ Image de présentation générée : app/resources/play-feature-1024x500.png (1024×500)')
}

await buildScreenshots()
await buildFeatureGraphic()
