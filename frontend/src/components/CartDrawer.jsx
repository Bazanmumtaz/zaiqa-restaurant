import { Link } from 'react-router-dom'
import { formatPKR } from '../utils/format'

export default function CartDrawer({ open, onClose, cart, onUpdateQty, onRemove }) {
  if (!open) return null
  const subtotal = (cart || []).reduce((a, i) => a + Number(i.line_total || 0), 0)
  return (
    <div className="drawer-overlay" onClick={onClose}>
      <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2>Your Cart ({(cart || []).length})</h2>
          <button className="btn btn-ghost" onClick={onClose} aria-label="Close cart">✕</button>
        </div>
        {(cart || []).length === 0 ? (
          <p className="empty-note" style={{ marginTop: 24 }}>
            Your cart is empty.<br />
            <Link to="/menu" onClick={onClose} style={{ fontWeight: 700 }}>Browse the menu →</Link>
          </p>
        ) : (
          <>
            <ul className="cart-list">
              {cart.map((item) => (
                <li key={item.id} className="cart-line">
                  <div className="cart-line-info">
                    <strong>{item.name}</strong>
                    <span className="cart-line-cust">
                      {item.customization_parsed?.size ? `${item.customization_parsed.size} · ` : ''}
                      {(item.customization_parsed?.extras || []).join(', ')}
                      {item.customization_parsed?.instructions ? ` · “${item.customization_parsed.instructions}”` : ''}
                    </span>
                    <span className="cart-line-price">{formatPKR(item.unit_price)} each</span>
                  </div>
                  <div className="qty-controls">
                    <button onClick={() => onUpdateQty(item.id, Math.max(1, item.quantity - 1))} aria-label="Decrease">−</button>
                    <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{item.quantity}</span>
                    <button onClick={() => onUpdateQty(item.id, Math.min(50, item.quantity + 1))} aria-label="Increase">+</button>
                  </div>
                  <span className="cart-line-total">{formatPKR(item.line_total)}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => onRemove(item.id)}>Remove</button>
                </li>
              ))}
            </ul>
            <div className="drawer-footer">
              <div className="drawer-subtotal">
                <span>Subtotal</span>
                <strong>{formatPKR(subtotal)}</strong>
              </div>
              <p className="fine-print" style={{ margin: '10px 0 14px' }}>
                Delivery fee (PKR 150, free over PKR 2,000) and 5% tax are calculated at checkout.
              </p>
              <Link className="btn btn-primary btn-block" to="/checkout" onClick={onClose}>Go to Checkout</Link>
              <Link className="btn btn-outline btn-block" to="/cart" onClick={onClose}>View Full Cart</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
