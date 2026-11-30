import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import './design-system/tokens.css'
import './design-system/global.css'
import './app.css'
import './pages.css'
import { Layout } from './components/Layout'
import { useSesi } from './lib/api'
import { Dashboard } from './pages/Dashboard'
import { HubArea, KurirPage } from './pages/HubKurir'
import { Login } from './pages/Login'
import { OrderDetail, OrderList } from './pages/Order'
import { Pemenuhan } from './pages/Pemenuhan'
import { ProdukPage } from './pages/Produk'
import { Stok } from './pages/Stok'
import { VoucherPage } from './pages/Voucher'

function Wajib({ children }: { children: ReactNode }) {
  const token = useSesi((s) => s.token)
  return token ? children : <Navigate to="/login" replace />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          element={
            <Wajib>
              <Layout />
            </Wajib>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="order" element={<OrderList />} />
          <Route path="order/:id" element={<OrderDetail />} />
          <Route path="pemenuhan" element={<Pemenuhan />} />
          <Route path="produk" element={<ProdukPage />} />
          <Route path="stok" element={<Stok />} />
          <Route path="voucher" element={<VoucherPage />} />
          <Route path="hub" element={<HubArea />} />
          <Route path="kurir" element={<KurirPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
