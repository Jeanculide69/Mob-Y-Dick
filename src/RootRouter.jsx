import { lazy, Suspense } from 'react'
import { Navigate, Routes, Route } from 'react-router-dom'
import App from './App.jsx'

// Univers caché « Oracle Terre & Ciel », chargé à la demande : zéro coût sur le bundle Mob-Y Dick
const OracleHubPage = lazy(() => import('./components/oracle/OracleHubPage.jsx'))
const TerreEtCielPage = lazy(() => import('./components/oracle/TerreEtCielPage.jsx'))
const OracleCroixPage = lazy(() => import('./components/oracle/OracleCroixPage.jsx'))
const OracleDailyPage = lazy(() => import('./components/oracle/OracleDailyPage.jsx'))
const OracleJournalPage = lazy(() => import('./components/oracle/OracleJournalPage.jsx'))
const OraclePrivacyPage = lazy(() => import('./components/oracle/OraclePrivacyPage.jsx'))

const oracleFallback = <div style={{ minHeight: '100vh', background: '#091324' }} />

export default function RootRouter() {
  return (
    <Routes>
      {/* /oracle : choix du tirage en tuiles */}
      <Route path="/oracle" element={<Suspense fallback={oracleFallback}><OracleHubPage /></Suspense>} />
      <Route path="/oracle/oui-medite" element={<Suspense fallback={oracleFallback}><TerreEtCielPage /></Suspense>} />
      <Route path="/oracle/croix" element={<Suspense fallback={oracleFallback}><OracleCroixPage /></Suspense>} />
      <Route path="/oracle/jour" element={<Suspense fallback={oracleFallback}><OracleDailyPage /></Suspense>} />
      <Route path="/oracle/journal" element={<Suspense fallback={oracleFallback}><OracleJournalPage /></Suspense>} />
      <Route path="/oracle/confidentialite" element={<Suspense fallback={oracleFallback}><OraclePrivacyPage /></Suspense>} />

      {/* Anciennes adresses → redirection */}
      <Route path="/terre-et-ciel" element={<Navigate to="/oracle/oui-medite" replace />} />
      <Route path="/terre-et-ciel/oracle" element={<Navigate to="/oracle/croix" replace />} />

      <Route path="/*" element={<App />} />
    </Routes>
  )
}
