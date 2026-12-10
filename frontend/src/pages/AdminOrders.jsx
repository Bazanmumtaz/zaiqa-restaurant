import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getOrders, advanceOrder } from '../services/dataService'
import { useAuth } from '../context/AuthContext'
import { useRealtime } from '../realtime/RealtimeContext'
import { formatPKR, formatDateTime } from '../utils/format'
import StatusBadge from '../components/StatusBadge'
import OrderTimeline from '../components/OrderTimeline'

const STATUSES = ['', 'pending', 'confirmed', 'preparing', 'ready', 'delivered', 'completed', 'cancelled']

export default function AdminOrders() {
  const { user } = useAuth()
  const { subscribe } = useRealtime()
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const statusRef = useRef(status)
  statusRef.current = status

  async function load() {
    setLoading(true)
    try { setOrders(await getOrders(user, status ? { status } : {})) } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Live order board: new orders appear and status changes patch in place.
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

  async function advance(order, next) {
    setError(''); setNotice('')
    try {
      await advanceOrder(user, order.id, next)
      setNotice(`${order.order_number} moved to ${next}.`)
      load()
    } catch (e) { setError(e.message || 'Could not update status') }
  }

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Order Management</h1>
      <p className="fine-print">Workflow: Pending → Confirmed → Preparing → Ready → Delivered (delivery) or Completed (pickup / dine-in). Invalid jumps are rejected by the server.</p>
      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice}</div>}
      <div className="tabs">
        {STATUSES.map((s) => <button key={s || 'all'} className={`tab ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{s === '' ? 'All' : s}</button>)}
      </div>
      {loading ? <p className="empty-note">Loading orders…</p> : orders.length === 0 ? (
        <p className="empty-note">No orders in this status.</p>
      ) : (
        <div className="order-board">
          {orders.map((o) => (
            <div key={o.id} className="order-card">
              <div className="order-card-head">
                <strong><Link to={`/track/${o.order_number}`}>{o.order_number}</Link></strong>
                <StatusBadge status={o.status} />
              </div>
              <p className="fine-print">{o.customer_name} · {o.order_type}{o.table_number ? ` · Table ${o.table_number}` : ''} · {formatDateTime(o.created_at)}</p>
              <OrderTimeline status={o.status} orderType={o.order_type} />
              <ul className="order-items-list">
                {(o.items || []).map((i, idx) => <li key={idx}>{i.quantity} × {i.name} — {formatPKR(i.line_total)}</li>)}
              </ul>
              <div className="totals-row"><span>Total</span><strong>{formatPKR(o.total)}</strong></div>
              <div className="order-actions">
                {(o.allowed_next || []).map((next) => (
                  <button key={next} className="btn btn-primary btn-sm" onClick={() => advance(o, next)}>
                    {next === 'cancelled' ? 'Cancel' : `Mark ${next}`}
                  </button>
                ))}
                {(!o.allowed_next || o.allowed_next.length === 0) && <span className="fine-print">No further actions — order is {o.status}.</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
