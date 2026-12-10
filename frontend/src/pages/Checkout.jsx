import { useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { getCart, getTables, placeOrder, validateCoupon } from '../services/dataService'
import { computeOrderTotals } from '../services/demoService'
import { useAuth } from '../context/AuthContext'
import { formatPKR } from '../utils/format'

export default function Checkout() {
  const { user } = useAuth()
  const { cart, refreshCart } = useOutletContext() || {}
  const navigate = useNavigate()
  const [tables, setTables] = useState([])
  const [orderType, setOrderType] = useState('delivery')
  const [address, setAddress] = useState(user?.address || '')
  const [tableId, setTableId] = useState('')
  const [timeSlot, setTimeSlot] = useState('19:00')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [couponCode, setCouponCode] = useState('')
  const [coupon, setCoupon] = useState(null)
  const [couponMsg, setCouponMsg] = useState('')
  const [error, setError] = useState('')
  const [placing, setPlacing] = useState(false)

  useEffect(() => { getTables().then(setTables).catch(() => setTables([])) }, [])
  useEffect(() => { if (user) refreshCart && refreshCart() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const items = cart || []
  const lines = items.map((i) => ({ unit_price: i.unit_price, quantity: i.quantity }))
  const totals = computeOrderTotals(lines, orderType, coupon)

  async function applyCoupon() {
    setCouponMsg('')
    if (!couponCode.trim()) { setCoupon(null); return }
    try {
      const c = await validateCoupon(couponCode.trim().toUpperCase())
      setCoupon(c)
      setCouponMsg(`${c.code}: ${Number(c.discount_percent)}% off (min order ${formatPKR(c.min_order)})`)
    } catch (e) { setCoupon(null); setCouponMsg(e.message || 'Invalid coupon') }
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (items.length === 0) { setError('Your cart is empty.'); return }
    if (orderType === 'delivery' && !address.trim()) { setError('Delivery address is required.'); return }
    if (orderType === 'dine-in' && !tableId) { setError('Please choose a table for dine-in.'); return }
    setPlacing(true)
    try {
      const order = await placeOrder(user, {
        order_type: orderType,
        items: items.map((i) => ({ menu_item_id: i.menu_item_id, quantity: i.quantity, customization: i.customization_parsed || i.customization || {} })),
        delivery_address: orderType === 'delivery' ? address.trim() : null,
        table_id: orderType === 'dine-in' ? Number(tableId) : null,
        coupon_code: coupon ? coupon.code : null,
        payment_method: paymentMethod,
      })
      refreshCart && refreshCart()
      navigate(`/track/${order.order_number || order.id}`, { state: { justPlaced: true } })
    } catch (err) { setError(err.message || 'Could not place the order') }
    finally { setPlacing(false) }
  }

  if (items.length === 0) {
    return <p className="empty-note">Your cart is empty. <Link to="/menu">Browse the menu</Link> first.</p>
  }

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Checkout</h1>
      {error && <div className="error-box">{error}</div>}
      <div className="info-box">
        <strong>Simulated payment (demo only).</strong> No real money is charged — choose any payment method and the order is recorded as a demo order.
      </div>
      <form onSubmit={submit}>
        <div className="grid-2">
          <div className="card">
            <h3>How would you like your food?</h3>
            <div className="radio-group">
              {['delivery', 'pickup', 'dine-in'].map((t) => (
                <label key={t} className={`radio-card ${orderType === t ? 'selected' : ''}`}>
                  <input type="radio" name="orderType" checked={orderType === t} onChange={() => setOrderType(t)} />
                  {t === 'delivery' ? 'Delivery' : t === 'pickup' ? 'Pickup' : 'Dine-in'}
                </label>
              ))}
            </div>
            {orderType === 'delivery' && (
              <>
                <label>Delivery address</label>
                <textarea rows="2" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House, street, area, city" />
                <label>Preferred time slot</label>
                <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
                  {['12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <p className="fine-print">Delivery fee PKR 150 — free on orders of PKR 2,000 or more (after discount).</p>
              </>
            )}
            {orderType === 'pickup' && (
              <>
                <label>Pickup time slot</label>
                <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
                  {['12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <p className="fine-print">Pick up from: Zaiqa Restaurant, Main Boulevard, Lahore. We will call you when it is ready.</p>
              </>
            )}
            {orderType === 'dine-in' && (
              <>
                <label>Choose a table</label>
                <select value={tableId} onChange={(e) => setTableId(e.target.value)}>
                  <option value="">Select a table…</option>
                  {tables.map((t) => <option key={t.id} value={t.id} disabled={t.status !== 'available'}>Table {t.table_number} — seats {t.capacity} ({t.status})</option>)}
                </select>
                <label>Dining time slot</label>
                <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
                  {['12:00', '13:00', '14:00', '18:00', '19:00', '20:00', '21:00', '22:00'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </>
            )}
            <h3 style={{ marginTop: 20 }}>Payment method (simulated)</h3>
            <div className="radio-group">
              {['cash', 'card', 'jazzcash', 'easypaisa'].map((m) => (
                <label key={m} className={`radio-card ${paymentMethod === m ? 'selected' : ''}`}>
                  <input type="radio" name="payment" checked={paymentMethod === m} onChange={() => setPaymentMethod(m)} />
                  {m === 'cash' ? 'Cash' : m === 'card' ? 'Card' : m === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'}
                </label>
              ))}
            </div>
            <p className="fine-print">Simulated payment (demo only) — no card details are collected and no money moves.</p>
          </div>
          <div>
            <div className="totals-box">
              <h3>Order Summary</h3>
              {items.map((i) => (
                <div key={i.id} className="totals-row"><span>{i.quantity} × {i.name}</span><strong>{formatPKR(i.line_total)}</strong></div>
              ))}
              <label>Coupon code</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="WELCOME10" />
                <button type="button" className="btn btn-outline" onClick={applyCoupon}>Apply</button>
              </div>
              {couponMsg && <p className={coupon ? 'success-box' : 'error-box'} style={{ marginTop: 8 }}>{couponMsg}</p>}
              <p className="fine-print">Try WELCOME10 (10% off, min PKR 1,000) or EID20 (20% off, min PKR 3,000).</p>
              <div className="totals-row"><span>Subtotal</span><strong>{formatPKR(totals.subtotal)}</strong></div>
              {totals.discount > 0 && <div className="totals-row"><span>Discount</span><strong>−{formatPKR(totals.discount)}</strong></div>}
              <div className="totals-row"><span>Delivery fee</span><strong>{totals.delivery_fee === 0 ? <span className="free">FREE</span> : formatPKR(totals.delivery_fee)}</strong></div>
              <div className="totals-row"><span>Tax (5%)</span><strong>{formatPKR(totals.tax)}</strong></div>
              <div className="totals-row total"><span>Total</span><span>{formatPKR(totals.total)}</span></div>
              <button type="submit" className="btn btn-primary btn-block" disabled={placing}>
                {placing ? 'Placing order…' : `Place Order — ${formatPKR(totals.total)}`}
              </button>
              <Link className="btn btn-outline btn-block" to="/cart">Back to Cart</Link>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
