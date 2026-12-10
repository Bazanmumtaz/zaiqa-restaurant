import { useEffect, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { getDish, addToCart } from '../services/dataService'
import { useAuth } from '../context/AuthContext'
import { formatPKR, spicyLabel, spicyChilli } from '../utils/format'
import { DishArt } from '../components/DishCard'
import { lineUnitPrice } from '../services/demoService'

export default function DishDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { refreshCart } = useOutletContext() || {}
  const [dish, setDish] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [size, setSize] = useState('')
  const [extras, setExtras] = useState([])
  const [instructions, setInstructions] = useState('')
  const [qty, setQty] = useState(1)

  useEffect(() => {
    getDish(id).then((d) => { setDish(d); if (d?.sizes?.length) setSize(d.sizes[0].name) })
      .catch((e) => setError(e.message || 'Dish not found'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <p className="empty-note">Loading dish…</p>
  if (error || !dish) return <div className="error-box">{error || 'Dish not found'} <Link to="/menu">Back to menu</Link></div>

  const sizeOpt = (dish.sizes || []).find((o) => o.name === size)
  const extraOpts = (dish.extras || []).filter((o) => extras.includes(o.name))
  const unitPrice = lineUnitPrice(dish.price, sizeOpt?.price_modifier, extraOpts)

  function toggleExtra(name) {
    setExtras((prev) => prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name])
  }

  async function handleAdd() {
    if (!user) { window.location.href = '/login'; return }
    try {
      await addToCart(user.id, { menu_item_id: dish.id, quantity: qty, customization: { size: size || undefined, extras, instructions: instructions.trim() || undefined } })
      refreshCart && refreshCart()
      setNotice(`${qty} × ${dish.name} added to cart`)
    } catch (e) { setError(e.message || 'Could not add to cart') }
  }

  return (
    <div>
      <Link to="/menu">← Back to menu</Link>
      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice} <Link to="/cart">View cart</Link></div>}
      <div className="grid-2" style={{ marginTop: 16 }}>
        <div>
          <DishArt dish={dish} size="lg" />
          <div className="card" style={{ marginTop: 16 }}>
            <h3>About this dish</h3>
            <p>{dish.description}</p>
            <p><strong>Category:</strong> {dish.category_name} · <strong>Prep time:</strong> ~{dish.prep_time_minutes} min</p>
            <p><strong>Spice level:</strong> {spicyLabel(dish.spicy_level)} {spicyChilli(dish.spicy_level)}</p>
            <p><strong>Diet:</strong> {dish.is_veg ? 'Vegetarian' : 'Non-vegetarian'}</p>
            {dish.recipe?.length > 0 && (
              <p className="fine-print">Made with: {dish.recipe.map((r) => `${r.ingredient_name} (${r.qty_per_serving} ${r.unit})`).join(', ')} per serving.</p>
            )}
          </div>
        </div>
        <div className="card">
          <h1 style={{ fontSize: 26 }}>{dish.name}</h1>
          <p className="dish-price" style={{ fontSize: 22 }}>{formatPKR(dish.price)} <span className="fine-print">base price</span></p>
          {!dish.is_available && <div className="error-box">This dish is currently unavailable.</div>}
          {dish.sizes?.length > 0 && (
            <div><label>Size</label>
              <div className="option-pills">
                {dish.sizes.map((o) => (
                  <button key={o.id} className={`option-pill ${size === o.name ? 'selected' : ''}`} onClick={() => setSize(o.name)}>
                    {o.name}{Number(o.price_modifier) > 0 ? ` (+${formatPKR(o.price_modifier)})` : ''}
                  </button>
                ))}
              </div>
            </div>
          )}
          {dish.extras?.length > 0 && (
            <div><label>Add-ons</label>
              <div className="option-pills">
                {dish.extras.map((o) => (
                  <button key={o.id} className={`option-pill ${extras.includes(o.name) ? 'selected' : ''}`} onClick={() => toggleExtra(o.name)}>
                    {o.name} (+{formatPKR(o.price_modifier)})
                  </button>
                ))}
              </div>
            </div>
          )}
          <label>Special instructions</label>
          <textarea rows="2" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="e.g. Less spicy, no onion, extra crispy…" />
          <label>Quantity</label>
          <div className="qty-controls">
            <button onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span><strong>{qty}</strong></span>
            <button onClick={() => setQty(Math.min(50, qty + 1))}>+</button>
          </div>
          <div className="totals-row total"><span>Total</span><span>{formatPKR(unitPrice * qty)}</span></div>
          <p className="fine-print">Unit price {formatPKR(unitPrice)} (base {formatPKR(dish.price)}{sizeOpt && Number(sizeOpt.price_modifier) ? ` + size ${formatPKR(sizeOpt.price_modifier)}` : ''}{extraOpts.length ? ` + extras ${formatPKR(extraOpts.reduce((a, o) => a + Number(o.price_modifier), 0))}` : ''})</p>
          <button className="btn btn-primary btn-block" disabled={!dish.is_available} onClick={handleAdd}>
            Add {qty} to Cart — {formatPKR(unitPrice * qty)}
          </button>
          <Link className="btn btn-outline btn-block" to="/cart">View Cart</Link>
        </div>
      </div>
    </div>
  )
}
