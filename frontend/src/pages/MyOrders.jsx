import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getOrders } from '../services/dataService'
import { useAuth } from '../context/AuthContext'
import { useRealtime } from '../realtime/RealtimeContext'
import { formatPKR, formatDateTime } from '../utils/format'
import StatusBadge from '../components/StatusBadge'

export default function MyOrders() {
  const { user } = useAuth()
  const { subscribe } = useRealtime()
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const statusRef = useRef(status)
  statusRef.current = status

  useEffect(() => {
    setLoading(true)
    getOrders(user, status ? { status } : {}).then(setOrders).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Live: own orders patch in place as the kitchen updates them.
  useEffect(() => {
    const patch = (order) => setOrders((prev) => {
      const i = prev.findIndex((o) => String(o.id) === String(order.id))
      if (i >= 0) { const next = [...prev]; next[i] = { ...prev[i], ...order }; return next }
      return prev
    })
    const unsubCreated = subscribe('order:created', ({ order }) => {
      if (!order) return
      if (statusRef.current && order.status !== statusRef.current) return
      setOrders((prev) => (prev.some((o) => String(o.id) === String(order.id)) ? prev : [order, ...prev]))
    })
    const unsubUpdated = subscribe('order:updated', ({ order }) => {
      if (!order) return
      if (statusRef.current && order.status !== statusRef.current) {
        setOrders((prev) => prev.filter((o) => String(o.id) !== String(order.id)))
      } else patch(order)
    })
    return () => { unsubCreated(); unsubUpdated() }
  }, [subscribe])

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>My Orders</h1>
      {error && <div className="error-box">{error}</div>}
      <div className="tabs">
        {['', 'pending', 'confirmed', 'preparing', 'ready', 'delivered', 'completed', 'cancelled'].map((s) => (
          <button key={s || 'all'} className={`tab ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{s === '' ? 'All' : s}</button>
        ))}
      </div>
      {loading ? <p className="empty-note">Loading orders…</p> : orders.length === 0 ? (
        <p className="empty-note">No orders yet. <Link to="/menu">Order something delicious</Link>.</p>
      ) : (
        <div className="table-wrap card">
          <table>
            <thead><tr><th>Order</th><th>Date</th><th>Type</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.order_number}</strong></td>
                  <td>{formatDateTime(o.created_at)}</td>
                  <td>{o.order_type}</td>
                  <td>{(o.items || []).reduce((a, i) => a + Number(i.quantity), 0)} item(s)</td>
                  <td><strong>{formatPKR(o.total)}</strong></td>
                  <td><StatusBadge status={o.status} /></td>
                  <td><Link to={`/track/${o.order_number}`}>Track</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
