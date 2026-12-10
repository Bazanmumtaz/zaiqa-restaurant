import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { getMenu, getCategories, addToCart } from '../services/dataService'
import { useAuth } from '../context/AuthContext'
import DishCard from '../components/DishCard'

export default function Home() {
  const { user } = useAuth()
  const { refreshCart } = useOutletContext() || {}
  const [featured, setFeatured] = useState([])
  const [categories, setCategories] = useState([])
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(null)

  useEffect(() => {
    getCategories().then(setCategories).catch(() => setCategories([]))
    getMenu({ limit: 50 }).then((r) => {
      const items = r.items || []
      const picks = [6, 5, 8, 10, 17, 1, 14, 3].map((id) => items.find((m) => Number(m.id) === Number(id))).filter(Boolean)
      setFeatured(picks.length ? picks : items.slice(0, 8))
    }).catch((e) => setError(e.message || 'Could not load the menu'))
  }, [])

  async function handleAdd(dish) {
    if (!user) { window.location.href = '/login'; return }
    setAdding(dish.id)
    try {
      const cust = {}
      if (dish.sizes?.length) cust.size = dish.sizes[0].name
      await addToCart(user.id, { menu_item_id: dish.id, quantity: 1, customization: cust })
      refreshCart && refreshCart()
    } catch (e) { setError(e.message || 'Could not add to cart') }
    finally { setAdding(null) }
  }

  return (
    <div>
      <section className="hero">
        <h1>Zaiqa Restaurant — Desi flavour, delivered hot.</h1>
        <p>Charcoal BBQ, slow-cooked karahi, biryani and fast food — made fresh in Lahore, delivered to your door in 45 minutes or ready for pickup and dine-in.</p>
        <div className="hero-actions">
          <Link className="btn btn-amber" to="/menu">Order Now</Link>
          <Link className="btn btn-outline" to="/reservations" style={{ background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,0.6)' }}>Book a Table</Link>
        </div>
        <div className="hero-meta">
          <span>🚚 Delivery · PKR 150 (free over 2,000)</span>
          <span>🕐 Open daily 12:00 – 23:00</span>
          <span>💳 JazzCash · EasyPaisa · Card</span>
        </div>
      </section>

      {error && <div className="error-box">{error}</div>}

      <h2 className="section-title">Browse by category</h2>
      <div className="category-strip">
        <Link className="cat-pill" to="/menu">All Dishes</Link>
        {categories.map((c) => (
          <Link key={c.id} className="cat-pill" to={`/menu?category=${c.slug}`}>{c.name}</Link>
        ))}
      </div>

      <h2 className="section-title">Chef's picks</h2>
      {featured.length === 0 ? <p className="empty-note">Loading dishes…</p> : (
        <div className="dish-grid">
          {featured.map((d) => (
            <DishCard key={d.id} dish={d} onAdd={handleAdd} adding={adding === d.id} />
          ))}
        </div>
      )}

      <div className="card" style={{ marginTop: 36 }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 8 }}>How it works</h2>
        <div className="how-steps">
          <div className="how-step">
            <div className="how-step-num">1</div>
            <strong>Browse &amp; customize</strong>
            <p>Pick your dish, choose size, extras and special instructions.</p>
          </div>
          <div className="how-step">
            <div className="how-step-num">2</div>
            <strong>Checkout your way</strong>
            <p>Delivery, pickup or dine-in. Payment is simulated — no real charge.</p>
          </div>
          <div className="how-step">
            <div className="how-step-num">3</div>
            <strong>Track live</strong>
            <p>Watch your order move from Pending → Preparing → Ready → Delivered in real time.</p>
          </div>
        </div>
        {!user && (
          <p style={{ marginTop: 20, textAlign: 'center', color: 'var(--muted)' }}>
            <Link to="/register" style={{ fontWeight: 700 }}>Create a free account</Link> to save your address and see order history — or try a demo login on the login page.
          </p>
        )}
      </div>
    </div>
  )
}
