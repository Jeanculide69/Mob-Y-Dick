import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import App from './App.jsx'

// Page cachée "Terre & Ciel" chargée à la demande : zéro coût sur le bundle Mob-Y Dick
const TerreEtCielPage = lazy(() => import('./components/oracle/TerreEtCielPage.jsx'))

export default function RootRouter() {
  return (
    <Routes>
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
