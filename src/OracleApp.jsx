// Appli Android « Les Cartes de Marc » : routes de l'oracle uniquement.
import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { setupNativeShell } from './components/oracle/oracleNative'

const OracleHubPage = lazy(() => import('./components/oracle/OracleHubPage.jsx'))
const OracleDailyPage = lazy(() => import('./components/oracle/OracleDailyPage.jsx'))
const OracleCroixPage = lazy(() => import('./components/oracle/OracleCroixPage.jsx'))
const OracleJournalPage = lazy(() => import('./components/oracle/OracleJournalPage.jsx'))
const TerreEtCielPage = lazy(() => import('./components/oracle/TerreEtCielPage.jsx'))
const OraclePrivacyPage = lazy(() => import('./components/oracle/OraclePrivacyPage.jsx'))

const fallback = <div style={{ minHeight: '100vh', background: '#091324' }} />

function NativeShell() {
  const navigate = useNavigate()
  useEffect(() => {
    setupNativeShell(navigate)
  }, [navigate])
  return null
}

export default function OracleApp() {
  return (
    <BrowserRouter>
      <NativeShell />
      <Suspense fallback={fallback}>
        <Routes>
          <Route path="/oracle" element={<OracleHubPage />} />
          <Route path="/oracle/jour" element={<OracleDailyPage />} />
          <Route path="/oracle/croix" element={<OracleCroixPage />} />
          <Route path="/oracle/journal" element={<OracleJournalPage />} />
          <Route path="/oracle/oui-medite" element={<TerreEtCielPage />} />
          <Route path="/oracle/confidentialite" element={<OraclePrivacyPage />} />
          <Route path="*" element={<Navigate to="/oracle" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
