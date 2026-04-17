import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import NotificationToaster from './components/NotificationToaster'
import NotificationCenter from './components/NotificationCenter'

const HomePage = lazy(() => import('./pages/HomePage'))
const CartPage = lazy(() => import('./pages/CartPage'))
const OrdersPage = lazy(() => import('./pages/OrdersPage'))
const LifecyclePage = lazy(() => import('./pages/LifecyclePage'))

function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <Suspense fallback={<p className="state-banner">Loading page...</p>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/order-lifecycle" element={<LifecyclePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <NotificationCenter />
      <NotificationToaster />
    </div>
  )
}

export default App
