// Génère les images sources de l'icône et de l'écran de démarrage de l'appli
// (puis : npx @capacitor/assets generate --android --assetPath app/resources).
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const here = path.dirname(fileURLToPath(import.meta.url))

const defs = `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0A1630"/>
      <stop offset="55%" stop-color="#1B2D55"/>
      <stop offset="100%" stop-color="#6E3523"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="46%" r="42%">
      <stop offset="0%" stop-color="#F2D38C" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#F2D38C" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FBE6AD"/>
      <stop offset="55%" stop-color="#D9B061"/>
      <stop offset="100%" stop-color="#A9743C"/>
    </linearGradient>
  </defs>`

// Emblème : croissant de lune + étoile + cercle doré, centré en (512,512), rayon utile ~300
const emblem = `
  <circle cx="512" cy="512" r="300" fill="none" stroke="url(#gold)" stroke-width="10" opacity="0.85"/>
  <circle cx="512" cy="512" r="270" fill="none" stroke="url(#gold)" stroke-width="3" stroke-dasharray="4 14" opacity="0.7"/>
  <path d="M560 300 A215 215 0 1 0 560 724 A170 170 0 1 1 560 300 Z" fill="url(#gold)"/>
  <path d="M640 380 L656 428 L706 432 L666 462 L680 510 L640 482 L600 510 L614 462 L574 432 L624 428 Z" fill="#FBE6AD"/>
  <circle cx="690" cy="600" r="9" fill="#FBE6AD"/>
  <circle cx="610" cy="650" r="6" fill="#FBE6AD" opacity="0.8"/>`

const background = `<rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="url(#glow)"/>`

const svg = (inner, w = 1024, h = 1024, viewBox = '0 0 1024 1024') =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${viewBox}">${defs}${inner}</svg>`)

async function main() {
  // Icône complète (anciens Android + Play Store)
  await sharp(svg(background + emblem)).png().toFile(path.join(here, 'icon-only.png'))
  // Icône adaptative : fond + premier plan (emblème réduit dans la zone sûre de 66 %)
  await sharp(svg(background)).png().toFile(path.join(here, 'icon-background.png'))
  await sharp(svg(`<g transform="translate(512 512) scale(0.78) translate(-512 -512)">${emblem}</g>`))
    .png()
    .toFile(path.join(here, 'icon-foreground.png'))
  // Écran de démarrage 2732×2732 : emblème au centre + titre
  const splash = svg(
    `<rect width="2732" height="2732" fill="url(#bg)"/><rect width="2732" height="2732" fill="url(#glow)"/>
     <g transform="translate(1366 1250) scale(1.15) translate(-512 -512)">${emblem}</g>
     <text x="1366" y="1830" text-anchor="middle" font-family="Georgia, serif" font-size="120" letter-spacing="24" fill="#F2D68F">LES CARTES DE MARC</text>
     <text x="1366" y="1930" text-anchor="middle" font-family="Georgia, serif" font-size="56" letter-spacing="14" fill="#D9B061" opacity="0.8">L’ORACLE TERRE &amp; CIEL</text>`,
    2732,
    2732,
    '0 0 2732 2732'
  )
  await sharp(splash).png().toFile(path.join(here, 'splash.png'))
  await sharp(splash).png().toFile(path.join(here, 'splash-dark.png'))
  // Visuel 512×512 pour la fiche Google Play
  await sharp(svg(background + emblem)).resize(512, 512).png().toFile(path.join(here, 'play-icon-512.png'))
  console.log('ok')
}

main()
