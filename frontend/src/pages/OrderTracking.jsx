import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { getOrder, cancelOrder } from '../services/dataService'
import { useAuth } from '../context/AuthContext'
import { useRealtime } from '../realtime/RealtimeContext'
import { formatPKR, formatDateTime } from '../utils/format'
import OrderTimeline from '../components/OrderTimeline'
import StatusBadge from '../components/StatusBadge'

export default function OrderTracking() {
  const { id } = useParams()
  const { user } = useAuth()
  const { subscribe } = useRealtime()
  const location = useLocation()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(location.state?.justPlaced ? 'Order placed successfully! Payment was simulated (demo only) — no money was charged.' : '')
  const orderRef = useRef(null)
  orderRef.current = order

  useEffect(() => {
    getOrder(user, id).then(setOrder).catch((e) => setError(e.message || 'Order not found'))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Live tracking: the timeline and status update the moment kitchen staff
  // change this order — no refresh needed.
  useEffect(() => subscribe('order:updated', ({ order: updated }) => {
    if (!updated) return
    const current = orderRef.current
    if (current && (String(updated.id) === String(current.id) || updated.order_number === current.order_number)) {
      setOrder((prev) => (prev ? { ...prev, ...updated } : prev))
      setNotice(`Order ${updated.order_number} is now ${updated.status}.`)
    }
  }), [subscribe])

  async function cancel() {
    if (!window.confirm('Cancel this order?')) return
    try { const updated = await cancelOrder(user, order.id); setOrder(updated); setNotice('Order cancelled.') } catch (e) { setError(e.message) }
  }

  if (error && !order) return <div className="error-box">{error} <Link to="/my-orders">Back to My Orders</Link></div>
  if (!order) return <p className="empty-note">Loading order…</p>

  return (
    <div>
      <Link to="/my-orders">← Back to My Orders</Link>
      {notice && <div className="success-box" style={{ marginTop: 12 }}>{notice}</div>}
      {error && <div className="error-box">{error}</div>}
      <div className="card" style={{ marginTop: 12 }}>
        <div className="order-card-head">
          <h1 style={{ fontSize: 22, margin: 0 }}>{order.order_number}</h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="fine-print">Placed {formatDateTime(order.created_at)} · {order.order_type === 'delivery' ? `Delivery to ${order.delivery_address}` : order.order_type === 'pickup' ? 'Pickup' : `Dine-in · Table ${order.table_number || '—'}`} · Payment: {order.payment_method} ({order.payment_status})</p>
        <OrderTimeline status={order.status} orderType={order.order_type} />
      </div>
      <div className="grid-2">
        <div className="card">
          <h3>Items</h3>
          <ul className="order-items-list">
            {(order.items || []).map((i, idx) => (
              <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
                <span>{i.quantity} × {i.name}
                  {i.customization_parsed?.size ? ` (${i.customization_parsed.size})` : ''}
                  {(i.customization_parsed?.extras || []).length ? ` + ${(i.customization_parsed.extras || []).join(', ')}` : ''}
                </span>
                <strong>{formatPKR(i.line_total)}</strong>
              </li>
            ))}
          </ul>
          {['pending', 'confirmed'].includes(order.status) && (
            <button className="btn btn-danger" onClick={cancel}>Cancel Order</button>
          )}
        </div>
        <div className="totals-box">
          <h3>Bill</h3>
          <div className="totals-row"><span>Subtotal</span><strong>{formatPKR(order.subtotal)}</strong></div>
          {Number(order.discount) > 0 && <div className="totals-row"><span>Discount</span><strong>−{formatPKR(order.discount)}</strong></div>}
          <div className="totals-row"><span>Delivery fee</span><strong>{Number(order.delivery_fee) === 0 ? 'FREE' : formatPKR(order.delivery_fee)}</strong></div>
          <div className="totals-row"><span>Tax (5%)</span><strong>{formatPKR(order.tax)}</strong></div>
          <div className="totals-row total"><span>Total</span><span>{formatPKR(order.total)}</span></div>
        </div>
      </div>
    </div>
  )
}
