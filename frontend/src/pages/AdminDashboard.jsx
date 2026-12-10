import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { getDashboard } from '../services/dataService'
import { useRealtime } from '../realtime/RealtimeContext'
import { formatPKR } from '../utils/format'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'

const PIE_COLORS = ['#B91C1C', '#F59E0B', '#7C3AED', '#047857', '#1D4ED8', '#B45309', '#15803D']

function feedTime(iso) {
  try { return new Date(iso).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) } catch { return '' }
}

export default function AdminDashboard() {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const { subscribe, feed, status: liveStatus } = useRealtime()
  useEffect(() => { getDashboard().then(setD).catch((e) => setError(e.message || 'Could not load dashboard')) }, [])
  // Live: fresh dashboard snapshot (KPIs, charts, live orders) pushed by the
  // server after every order / reservation / table change — no refresh needed.
  useEffect(() => subscribe('dashboard:updated', (p) => { if (p?.dashboard) setD(p.dashboard) }), [subscribe])
  if (error) return <div className="error-box">{error}</div>
  if (!d) return <p className="empty-note">Loading dashboard…</p>
  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Restaurant Dashboard</h1>
      <div className="stat-grid">
        <StatCard label="Revenue today" value={formatPKR(d.todayRevenue)} sub={`${d.ordersToday} order(s) today`} accent="#B91C1C" />
        <StatCard label="Orders today" value={d.ordersToday} sub={`Revenue this week: ${formatPKR(d.revenueWeek)}`} accent="#F59E0B" />
        <StatCard label="Avg order value (today)" value={formatPKR(d.avgOrderValue)} sub="Across today's paid orders" accent="#7C3AED" />
        <StatCard label="Reservations today" value={d.reservationsToday} sub={`${d.counts.dishes} dishes · ${d.counts.customers} customers · ${d.counts.tables} tables`} accent="#047857" />
      </div>
      {d.lowStock?.length > 0 && (
        <div className="alert-box">
          <strong>Low stock alert:</strong> {d.lowStock.map((i) => `${i.name} (${Number(i.stock_qty)} ${i.unit} left, reorder at ${Number(i.reorder_level)})`).join('; ')}.
          {' '}<Link to="/admin/ingredients">Manage ingredients</Link>
        </div>
      )}
      <div className="grid-2">
        <div className="card">
          <h3>Daily revenue (last 14 days)</h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={d.dailyRevenue || []}>
                <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatPKR(v)} />
                <Bar dataKey="revenue" fill="#B91C1C" name="Revenue (PKR)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3>Orders by status</h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={d.ordersByStatus || []} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={90} label={({ status, count }) => `${status}: ${count}`}>
                  {(d.ordersByStatus || []).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <h3>Top dishes</h3>
          {(!d.topDishes || d.topDishes.length === 0) ? <p className="fine-print">No sales yet.</p> : (
            <table><thead><tr><th>Dish</th><th>Sold</th><th>Revenue</th></tr></thead>
            <tbody>{d.topDishes.map((x) => <tr key={x.id}><td>{x.name}</td><td>{x.qty_sold}</td><td>{formatPKR(x.revenue)}</td></tr>)}</tbody></table>
          )}
        </div>
        <div className="card">
          <h3>Live orders — needs attention</h3>
          {(!d.pendingOrders || d.pendingOrders.length === 0) ? <p className="fine-print">No live orders. <Link to="/admin/orders">View all orders</Link>.</p> : (
            <table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>{d.pendingOrders.map((o) => <tr key={o.id}><td><Link to={`/track/${o.order_number}`}>{o.order_number}</Link></td><td>{o.customer_name}</td><td>{formatPKR(o.total)}</td><td><StatusBadge status={o.status} /></td></tr>)}</tbody></table>
          )}
          <p style={{ marginTop: 12 }}><Link className="btn btn-primary btn-sm" to="/admin/orders">Open Order Board</Link></p>
        </div>
      </div>
      <div className="card">
        <h3>Live activity {liveStatus === 'live' ? '(live)' : liveStatus === 'simulated' ? '(simulated live)' : '(offline — updates when you reload)'}</h3>
        {feed.length === 0 ? (
          <p className="fine-print">No live events yet. New orders, status changes, reservations and table updates will appear here as they happen.</p>
        ) : (
          <ul className="activity-feed">
            {feed.slice(0, 10).map((n) => (
              <li key={n.id}>
                <span className="activity-time">{feedTime(n.at)}</span>
                <span><strong>{n.title}</strong> — {n.message}</span>
                {n.simulated && <span className="sim-tag">Simulated</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
