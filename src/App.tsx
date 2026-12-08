import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { TradeBookProvider, useTradeBook } from '@/context/TradeBookContext'
import { AiRestockPage } from '@/pages/AiRestockPage'
import { CustomerCreditPage } from '@/pages/CustomerCreditPage'
import { InventoryStockPage } from '@/pages/InventoryStockPage'
import { LoginSetupPage } from '@/pages/LoginSetupPage'
import { RecordSalePage } from '@/pages/RecordSalePage'
import { SalesReportsPage } from '@/pages/SalesReportsPage'
import { TraderDashboardPage } from '@/pages/TraderDashboardPage'

/** Sends signed-out users to the login / shop setup screen. */
function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useTradeBook()
  return isAuthenticated ? children : <Navigate to="/login" replace />
}

const protectedRoutes = [
  { path: '/', element: <TraderDashboardPage /> },
  { path: '/sales', element: <SalesReportsPage /> },
  { path: '/stock', element: <InventoryStockPage /> },
  { path: '/credit', element: <CustomerCreditPage /> },
  { path: '/record-sale', element: <RecordSalePage /> },
  { path: '/ai-restock', element: <AiRestockPage /> },
]

export function App() {
  return (
    <BrowserRouter>
      <TradeBookProvider>
        <Routes>
          <Route path="/login" element={<LoginSetupPage />} />
          {protectedRoutes.map(({ path, element }) => (
            <Route key={path} path={path} element={<RequireAuth>{element}</RequireAuth>} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster position="top-center" />
      </TradeBookProvider>
    </BrowserRouter>
  )
}

export default App
