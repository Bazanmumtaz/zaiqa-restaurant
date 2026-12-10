import { useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { getMenu, getCategories, addToCart } from '../services/dataService'
import { useAuth } from '../context/AuthContext'
import DishCard from '../components/DishCard'

export default function Menu() {
  const { user } = useAuth()
  const { refreshCart } = useOutletContext() || {}
  const [params, setParams] = useSearchParams()
  const [dishes, setDishes] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [f, setF] = useState({
    search: params.get('search') || '',
    category: params.get('category') || '',
    is_veg: params.get('is_veg') || '',
    spicy_level: params.get('spicy_level') || '',
    min_price: params.get('min_price') || '',
    max_price: params.get('max_price') || '',
  })

  useEffect(() => { getCategories().then(setCategories).catch(() => setCategories([])) }, [])

  useEffect(() => {
    setLoading(true)
    const query = { limit: 100 }
    if (f.search) query.search = f.search
    if (f.category) query.category = f.category
    if (f.is_veg !== '') query.is_veg = f.is_veg
    if (f.spicy_level !== '') query.spicy_level = f.spicy_level
    if (f.min_price) query.min_price = f.min_price
    if (f.max_price) query.max_price = f.max_price
    getMenu(query)
      .then((r) => setDishes(r.items || []))
      .catch((e) => setError(e.message || 'Could not load the menu'))
      .finally(() => setLoading(false))
  }, [f.search, f.category, f.is_veg, f.spicy_level, f.min_price, f.max_price])

  function update(key, value) {
    setF((prev) => ({ ...prev, [key]: value }))
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    setParams(next, { replace: true })
  }

  async function handleAdd(dish) {
    if (!user) { window.location.href = '/login'; return }
    try {
      const cust = {}
      if (dish.sizes?.length) cust.size = dish.sizes[0].name
      await addToCart(user.id, { menu_item_id: dish.id, quantity: 1, customization: cust })
      refreshCart && refreshCart()
      setNotice(`${dish.name} added to cart`)
      setTimeout(() => setNotice(''), 2500)
    } catch (e) { setError(e.message || 'Could not add to cart') }
  }

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Our Menu</h1>
      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice}</div>}
      <div className="filters">
        <div><label>Search dishes</label><input value={f.search} onChange={(e) => update('search', e.target.value)} placeholder="Biryani, karahi, burger…" /></div>
        <div><label>Category</label><select value={f.category} onChange={(e) => update('category', e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select></div>
        <div><label>Veg / Non-veg</label><select value={f.is_veg} onChange={(e) => update('is_veg', e.target.value)}>
          <option value="">All</option><option value="true">Vegetarian</option><option value="false">Non-vegetarian</option>
        </select></div>
        <div><label>Spicy level</label><select value={f.spicy_level} onChange={(e) => update('spicy_level', e.target.value)}>
          <option value="">Any</option><option value="0">Not spicy</option><option value="1">Mild</option><option value="2">Medium</option><option value="3">Hot</option>
        </select></div>
        <div><label>Price range (PKR)</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input type="number" min="0" placeholder="Min" value={f.min_price} onChange={(e) => update('min_price', e.target.value)} />
            <input type="number" min="0" placeholder="Max" value={f.max_price} onChange={(e) => update('max_price', e.target.value)} />
          </div>
        </div>
      </div>
      {loading ? <p className="empty-note">Loading menu…</p> : dishes.length === 0 ? (
        <p className="empty-note">No dishes match your filters. Try clearing the search or price range.</p>
      ) : (
        <>
          <p className="legend-note">{dishes.length} dish{dishes.length === 1 ? '' : 'es'} found</p>
          <div className="dish-grid">{dishes.map((d) => <DishCard key={d.id} dish={d} onAdd={handleAdd} />)}</div>
        </>
      )}
    </div>
  )
}
