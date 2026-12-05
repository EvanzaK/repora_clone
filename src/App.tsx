import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CashlyProvider, useCashly } from './context/CashlyContext'
import { Layout } from './components/Layout'
import { ErrorBoundary } from './components/ErrorBoundary'
import { PinLockScreen } from './components/PinLockScreen'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage } from './pages/DashboardPage'
import { WalletsPage } from './pages/WalletsPage'
import { TransactionsPage } from './pages/TransactionsPage'
import { AIAssistantPage } from './pages/AIAssistantPage'
import { BudgetPage } from './pages/BudgetPage'
import { GoalsPage } from './pages/GoalsPage'
import { AssetsPage } from './pages/AssetsPage'
import { DebtsPage } from './pages/DebtsPage'
import { ReportsPage } from './pages/ReportsPage'
import { AutomationPage } from './pages/AutomationPage'
import { ProfilePage } from './pages/ProfilePage'

const AppRoutes: React.FC = () => {
  const { loading, isAuthenticated, passwordRecovery, appPinEnabled, pinUnlocked } = useCashly()

  if (loading) {
    return (
      <main className="min-h-screen bg-cashly-bg flex flex-col items-center justify-center gap-3" role="status" aria-live="polite">
        <div className="w-12 h-12 rounded-xl bg-primary-900 flex items-center justify-center text-white font-bold text-xl" aria-hidden="true">
          C
        </div>
        <span className="text-xs font-semibold text-cashly-muted">Memuat data Cashly...</span>
      </main>
    )
  }

  if (!isAuthenticated || passwordRecovery) {
    return <AuthPage />
  }

  if (appPinEnabled && !pinUnlocked) {
    return <PinLockScreen />
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/dompet" element={<WalletsPage />} />
        <Route path="/transaksi" element={<TransactionsPage />} />
        <Route path="/ai" element={<AIAssistantPage />} />
        <Route path="/budget" element={<BudgetPage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/aset" element={<AssetsPage />} />
        <Route path="/investasi" element={<AssetsPage onlyInvestments />} />
        <Route path="/utang" element={<DebtsPage />} />
        <Route path="/laporan" element={<ReportsPage />} />
        <Route path="/automasi" element={<AutomationPage />} />
        <Route path="/profil" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <CashlyProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </CashlyProvider>
    </ErrorBoundary>
  )
}
