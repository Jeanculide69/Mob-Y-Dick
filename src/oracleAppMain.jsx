// Point d'entrée de l'appli Android « Les Cartes de Marc » (Capacitor).
// Ne contient que l'univers de l'oracle : rien du site Mob-Y Dick.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './oracleApp.css'
import OracleApp from './OracleApp.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <OracleApp />
  </StrictMode>
)
