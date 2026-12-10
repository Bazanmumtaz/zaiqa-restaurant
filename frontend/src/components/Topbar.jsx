import { useAuth } from '../context/AuthContext'
import LiveIndicator from './LiveIndicator'
import NotificationBell from './NotificationBell'

export default function Topbar({ onMenu, title, cartCount = 0, onCartClick }) {
  const { user, demoMode, logout } = useAuth()
  return (
    <header className="topbar">
      <button className="menu-btn" onClick={onMenu} aria-label="Open menu">☰</button>
      <h1 className="topbar-title">{title}</h1>
      <div className="topbar-right">
        <LiveIndicator />
        {user && <NotificationBell />}
        {user?.role === 'customer' && (
          <button className="cart-btn" onClick={onCartClick} aria-label={`Cart, ${cartCount} items`}>
            🛒 Cart {cartCount > 0 && <span style={{ fontWeight: 800 }}>({cartCount})</span>}
          </button>
        )}
        {demoMode && <span className="demo-pill">Demo Mode</span>}
        {user && (
          <span className="topbar-user">
            {user.name} <em>({user.role})</em>
          </span>
        )}
        {user && (
          <button className="btn btn-ghost btn-sm" onClick={logout}>Logout</button>
        )}
      </div>
    </header>
  )
}
