import { NavLink, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth()
  const role = user?.role
  const staff = role === 'staff' || role === 'admin'
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <Link className="brand" to="/" onClick={onClose}>
        <span className="brand-mark">Z</span>
        <span className="brand-text">
          <strong>Zaiqa</strong>
          <small>Restaurant · Lahore</small>
        </span>
      </Link>
      <nav className="nav">
        <NavLink to="/" end onClick={onClose}>🏠 Home</NavLink>
        <NavLink to="/menu" onClick={onClose}>📋 Menu</NavLink>
        {user && <NavLink to="/my-orders" onClick={onClose}>📦 My Orders</NavLink>}
        {user && <NavLink to="/reservations" onClick={onClose}>🗓️ Reservations</NavLink>}
        {staff && <div className="nav-section">Staff &amp; Admin</div>}
        {staff && <NavLink to="/admin" onClick={onClose}>📊 Dashboard</NavLink>}
        {staff && <NavLink to="/admin/orders" onClick={onClose}>🔥 Orders</NavLink>}
        {staff && <NavLink to="/admin/menu" onClick={onClose}>✏️ Menu Management</NavLink>}
        {staff && <NavLink to="/admin/tables" onClick={onClose}>🪑 Tables</NavLink>}
        {staff && <NavLink to="/admin/reservations" onClick={onClose}>📅 Reservations</NavLink>}
        {staff && <NavLink to="/admin/ingredients" onClick={onClose}>🥬 Ingredients &amp; Stock</NavLink>}
        {staff && <NavLink to="/admin/reports" onClick={onClose}>📈 Sales Reports</NavLink>}
        {role === 'admin' && <NavLink to="/admin/staff" onClick={onClose}>👥 Staff &amp; Customers</NavLink>}
      </nav>
      <div className="sidebar-foot">
        <p style={{ fontWeight: 600 }}>Delivery · Pickup · Dine-in</p>
        <p className="fine-print" style={{ color: '#C9A0A6' }}>
          Open 12:00 – 23:00 daily<br />051-111-000-000
        </p>
      </div>
    </aside>
  )
}
