import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { RealtimeProvider } from './realtime/RealtimeContext'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import CartDrawer from './components/CartDrawer'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Menu from './pages/Menu'
import DishDetail from './pages/DishDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import OrderTracking from './pages/OrderTracking'
import MyOrders from './pages/MyOrders'
import Reservations from './pages/Reservations'
import AdminDashboard from './pages/AdminDashboard'
import AdminMenu from './pages/AdminMenu'
import AdminOrders from './pages/AdminOrders'
import AdminTables from './pages/AdminTables'
import AdminReservations from './pages/AdminReservations'
import AdminIngredients from './pages/AdminIngredients'
import AdminStaff from './pages/AdminStaff'
import AdminReports from './pages/AdminReports'
import { getCart, updateCartItem, removeCartItem } from './services/dataService'
import { resetDemo } from './services/demoService'

function ProtectedRoute({ roles }) {
  const { token, user, loading } = useAuth()
  if (loading) return <div className="loading-screen">Loading Zaiqa…</div>
  if (!token) return <Navigate to="/login" replace />
  if (roles && user && !roles.includes(user.role)) return <Navigate to="/" replace />
  return <Outlet />
}

function Layout({ title }) {
  const { user, demoMode, apiAvailable } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)

  async function refreshCart() {
    if (!user) { setCart([]); return }
    try { setCart(await getCart(user.id)) } catch { setCart([]) }
  }
  useEffect(() => { refreshCart() }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function changeQty(id, qty) {
    try { await updateCartItem(user.id, id, { quantity: qty }); refreshCart() } catch { /* cart errors surface on the Cart page */ }
  }
  async function removeItem(id) {
    try { await removeCartItem(user.id, id); refreshCart() } catch { /* ignore */ }
  }

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}
      <main className="main">
        <Topbar onMenu={() => setMenuOpen(true)} title={title} cartCount={(cart || []).reduce((a, i) => a + Number(i.quantity || 0), 0)} onCartClick={() => setCartOpen(true)} />
        {demoMode && (
          <div className="demo-banner">
            <strong>Demo Mode</strong> — the backend is unreachable, so you are browsing local sample data. Orders, stock and reservations update in this browser only.
            <button className="btn btn-ghost btn-sm" onClick={() => { resetDemo(); window.location.reload() }}>Reset demo data</button>
          </div>
        )}
        {!apiAvailable && !demoMode && (
          <div className="demo-banner">Backend unreachable — some actions may fall back to Demo Mode.</div>
        )}
        <div className="content">
          <Outlet context={{ onMenu: () => setMenuOpen(true), cart, refreshCart, cartOpen, setCartOpen }} />
        </div>
      </main>
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} cart={cart} onUpdateQty={changeQty} onRemove={removeItem} />
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <RealtimeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          {/* Public shop — no login needed to browse */}
          <Route element={<Layout title="Zaiqa Restaurant" />}>
            <Route path="/" element={<Home />} />
            <Route path="/menu" element={<Menu />} />
            <Route path="/dish/:id" element={<DishDetail />} />
          </Route>
          {/* Customer — logged in */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout title="Zaiqa Restaurant" />}>
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/track/:id" element={<OrderTracking />} />
              <Route path="/my-orders" element={<MyOrders />} />
              <Route path="/reservations" element={<Reservations />} />
            </Route>
          </Route>
          {/* Staff / Admin */}
          <Route element={<ProtectedRoute roles={['staff', 'admin']} />}>
            <Route element={<Layout title="Zaiqa Restaurant — Staff" />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/orders" element={<AdminOrders />} />
              <Route path="/admin/menu" element={<AdminMenu />} />
              <Route path="/admin/tables" element={<AdminTables />} />
              <Route path="/admin/reservations" element={<AdminReservations />} />
              <Route path="/admin/ingredients" element={<AdminIngredients />} />
              <Route path="/admin/reports" element={<AdminReports />} />
            </Route>
          </Route>
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route element={<Layout title="Zaiqa Restaurant — Admin" />}>
              <Route path="/admin/staff" element={<AdminStaff />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </RealtimeProvider>
    </AuthProvider>
  )
}
