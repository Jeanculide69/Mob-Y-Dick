// Construction de l'appli Android « Les Cartes de Marc » (Capacitor) :
//   npm run build:app   →   dist-app/   (puis npx cap sync android)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const here = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(here, 'dist-app')

// Seul le son d'ambiance est nécessaire : on ne copie pas tout public/ (images du site).
function copyOracleAssets() {
  return {
    name: 'copy-oracle-assets',
    closeBundle() {
      const files = [
        'sounds/oracle-voyage-zen.mp3',
        'sounds/oracle-lofi-mystique.mp3',
      ]
      for (const f of files) {
        const dest = path.join(outDir, f)
        fs.mkdirSync(path.dirname(dest), { recursive: true })
        fs.copyFileSync(path.join(here, 'public', f), dest)
      }
    },
  }
}

export default defineConfig({
  root: path.join(here, 'app'),
  envDir: here,
  publicDir: false,
  plugins: [react(), copyOracleAssets()],
  build: {
    outDir,
    emptyOutDir: true,
  },
})
