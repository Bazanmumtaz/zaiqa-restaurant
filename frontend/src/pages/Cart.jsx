import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { getCart, updateCartItem, removeCartItem, clearCart } from '../services/dataService'
import { useAuth } from '../context/AuthContext'
import { formatPKR } from '../utils/format'

export default function Cart() {
  const { user } = useAuth()
  const { cart, refreshCart } = useOutletContext() || {}
  const [localCart, setLocalCart] = useState(cart || [])
  const [error, setError] = useState('')

  useEffect(() => { setLocalCart(cart || []) }, [cart])
  useEffect(() => { if (user) refreshCart && refreshCart() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function changeQty(id, qty) {
    try { await updateCartItem(user.id, id, { quantity: qty }); refreshCart() } catch (e) { setError(e.message) }
  }
  async function remove(id) {
    try { await removeCartItem(user.id, id); refreshCart() } catch (e) { setError(e.message) }
  }
  async function clear() {
    try { await clearCart(user.id); refreshCart() } catch (e) { setError(e.message) }
  }

  const items = localCart
  const subtotal = items.reduce((a, i) => a + Number(i.line_total || 0), 0)

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Your Cart</h1>
      {error && <div className="error-box">{error}</div>}
      {items.length === 0 ? (
        <p className="empty-note">Your cart is empty. <Link to="/menu">Browse the menu</Link> to add something tasty.</p>
      ) : (
        <div className="grid-2">
          <div className="card">
            <ul className="cart-list">
              {items.map((item) => (
                <li key={item.id} className="cart-line">
                  <div className="cart-line-info">
                    <strong><Link to={`/dish/${item.menu_item_id}`}>{item.name}</Link></strong>
                    <span className="cart-line-cust">
                      {item.customization_parsed?.size ? `${item.customization_parsed.size} · ` : ''}
                      {(item.customization_parsed?.extras || []).join(', ')}
                      {item.customization_parsed?.instructions ? ` · “${item.customization_parsed.instructions}”` : ''}
                    </span>
                    <span className="cart-line-price">{formatPKR(item.unit_price)} each</span>
                  </div>
                  <div className="qty-controls">
                    <button onClick={() => changeQty(item.id, Math.max(1, item.quantity - 1))}>−</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => changeQty(item.id, Math.min(50, item.quantity + 1))}>+</button>
                  </div>
                  <span className="cart-line-total">{formatPKR(item.line_total)}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => remove(item.id)}>Remove</button>
                </li>
              ))}
            </ul>
            <button className="btn btn-danger btn-sm" onClick={clear} style={{ marginTop: 12 }}>Clear Cart</button>
          </div>
          <div className="totals-box">
            <h3>Order Summary</h3>
            <div className="totals-row"><span>Subtotal</span><strong>{formatPKR(subtotal)}</strong></div>
            <div className="totals-row"><span>Delivery fee</span><span>Calculated at checkout (PKR 150, free over PKR 2,000)</span></div>
            <div className="totals-row"><span>Tax</span><span>5% at checkout</span></div>
            <div className="totals-row total"><span>Subtotal</span><span>{formatPKR(subtotal)}</span></div>
            <Link className="btn btn-primary btn-block" to="/checkout">Proceed to Checkout</Link>
            <Link className="btn btn-outline btn-block" to="/menu">Continue Shopping</Link>
          </div>
        </div>
      )}
    </div>
  )
}
