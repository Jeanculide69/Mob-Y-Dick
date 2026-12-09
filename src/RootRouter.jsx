import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import App from './App.jsx'

// Page cachée "Terre & Ciel" chargée à la demande : zéro coût sur le bundle Mob-Y Dick
const TerreEtCielPage = lazy(() => import('./components/oracle/TerreEtCielPage.jsx'))
// Oracle complet (32 cartes, tirage en croix, lecture de la voyante calculée en local)
const OracleCroixPage = lazy(() => import('./components/oracle/OracleCroixPage.jsx'))

export default function RootRouter() {
  return (
    <Routes>
      <Route
        path="/terre-et-ciel/oracle"
        element={
          <Suspense fallback={<div style={{ minHeight: '100vh', background: '#091324' }} />}>
            <OracleCroixPage />
          </Suspense>
        }
      />
      <Route
        path="/terre-et-ciel"
        element={
          <Suspense fallback={<div style={{ minHeight: '100vh', background: '#091324' }} />}>
            <TerreEtCielPage />
          </Suspense>
        }
      />
      <Route path="/*" element={<App />} />
    </Routes>
  )
}
