import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { TradeBookProvider } from '@/context/TradeBookContext'
import { AiRestockPage } from '@/pages/AiRestockPage'
import { CustomerCreditPage } from '@/pages/CustomerCreditPage'
import { InventoryStockPage } from '@/pages/InventoryStockPage'
import { LoginSetupPage } from '@/pages/LoginSetupPage'
import { RecordSalePage } from '@/pages/RecordSalePage'
import { SalesReportsPage } from '@/pages/SalesReportsPage'
import { TraderDashboardPage } from '@/pages/TraderDashboardPage'

export function App() {
  return (
    <BrowserRouter>
      <TradeBookProvider>
        <Routes>
          <Route path="/" element={<TraderDashboardPage />} />
          <Route path="/login" element={<LoginSetupPage />} />
          <Route path="/sales" element={<SalesReportsPage />} />
          <Route path="/stock" element={<InventoryStockPage />} />
          <Route path="/credit" element={<CustomerCreditPage />} />
          <Route path="/record-sale" element={<RecordSalePage />} />
          <Route path="/ai-restock" element={<AiRestockPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster position="top-center" />
      </TradeBookProvider>
    </BrowserRouter>
  )
}

export default App
