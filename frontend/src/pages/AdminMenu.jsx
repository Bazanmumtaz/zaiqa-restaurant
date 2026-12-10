import { useEffect, useState } from 'react'
import { getMenu, getCategories, saveDish, deleteDish, toggleDishAvailability, createCategory, deleteCategory } from '../services/dataService'
import { formatPKR, spicyLabel } from '../utils/format'

const EMPTY = { name: '', description: '', category_id: '', price: '', image_url: '', is_veg: false, spicy_level: 0, prep_time_minutes: 20, is_available: true, options: [], recipe: [] }

export default function AdminMenu() {
  const [dishes, setDishes] = useState([])
  const [categories, setCategories] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [newCat, setNewCat] = useState('')
  const [optionsText, setOptionsText] = useState('')

  async function load() {
    try {
      const [m, c] = await Promise.all([getMenu({ limit: 100 }), getCategories()])
      setDishes(m.items || []); setCategories(c || [])
    } catch (e) { setError(e.message) }
  }
  useEffect(() => { load() }, [])

  function startEdit(d) {
    setEditing(d.id)
    setForm({ name: d.name, description: d.description || '', category_id: String(d.category_id), price: d.price, image_url: d.image_url || '', is_veg: !!d.is_veg, spicy_level: d.spicy_level || 0, prep_time_minutes: d.prep_time_minutes || 20, is_available: !!d.is_available })
    setOptionsText((d.options || []).map((o) => `${o.option_type}:${o.name}:${o.price_modifier}`).join('\n'))
  }
  function startNew() { setEditing('new'); setForm(EMPTY); setOptionsText('') }

  function parseOptions(text) {
    return text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [option_type, name, price_modifier] = l.split(':')
      return { option_type: (option_type || '').trim(), name: (name || '').trim(), price_modifier: Number(price_modifier || 0) }
    }).filter((o) => o.name && ['size', 'extra'].includes(o.option_type))
  }

  async function submit(e) {
    e.preventDefault()
    setError(''); setNotice('')
    const payload = { ...form, category_id: Number(form.category_id), price: Number(form.price), spicy_level: Number(form.spicy_level), prep_time_minutes: Number(form.prep_time_minutes), options: parseOptions(optionsText) }
    if (!payload.category_id) { setError('Please choose a category.'); return }
    try {
      await saveDish(payload, editing === 'new' ? null : editing)
      setNotice(editing === 'new' ? 'Dish created.' : 'Dish updated.')
      setEditing(null); load()
    } catch (err) { setError(err.message || 'Could not save dish') }
  }
  async function remove(id, name) {
    if (!window.confirm(`Delete "${name}"? This also removes its options and recipe.`)) return
    try { await deleteDish(id); setNotice('Dish deleted.'); load() } catch (e) { setError(e.message) }
  }
  async function toggle(id, current) {
    try { await toggleDishAvailability(id, !current); load() } catch (e) { setError(e.message) }
  }
  async function addCategory(e) {
    e.preventDefault()
    if (!newCat.trim()) return
    try { await createCategory({ name: newCat.trim() }); setNewCat(''); setNotice('Category created.'); load() } catch (err) { setError(err.message) }
  }
  async function removeCategory(id, name) {
    if (!window.confirm(`Delete category "${name}"? It must have no dishes.`)) return
    try { await deleteCategory(id); setNotice('Category deleted.'); load() } catch (e) { setError(e.message) }
  }

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Menu Management</h1>
      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice}</div>}

      <div className="card">
        <h3>Categories</h3>
        <div className="category-strip">
          {categories.map((c) => (
            <span key={c.id} className="cat-pill">{c.name} <button className="btn btn-ghost btn-sm" onClick={() => removeCategory(c.id, c.name)} title="Delete category">✕</button></span>
          ))}
        </div>
        <form onSubmit={addCategory} style={{ display: 'flex', gap: 8, maxWidth: 420 }}>
          <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category name, e.g. Shawarma" />
          <button className="btn btn-outline" type="submit">Add Category</button>
        </form>
      </div>

      <button className="btn btn-primary" onClick={startNew} style={{ marginBottom: 16 }}>+ Add New Dish</button>

      {editing && (
        <form className="card" onSubmit={submit}>
          <h3>{editing === 'new' ? 'New dish' : 'Edit dish'}</h3>
          <div className="form-row">
            <div><label>Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div><label>Category</label><select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} required>
              <option value="">Select…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          </div>
          <label>Description</label>
          <textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="form-row-3">
            <div><label>Price (PKR)</label><input type="number" min="1" step="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></div>
            <div><label>Spicy level (0–3)</label><input type="number" min="0" max="3" value={form.spicy_level} onChange={(e) => setForm({ ...form, spicy_level: e.target.value })} /></div>
            <div><label>Prep time (minutes)</label><input type="number" min="1" value={form.prep_time_minutes} onChange={(e) => setForm({ ...form, prep_time_minutes: e.target.value })} /></div>
          </div>
          <label>Image URL (optional — leave blank for the styled placeholder)</label>
          <input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://…" />
          <div className="checkbox-row">
            <input type="checkbox" checked={form.is_veg} onChange={(e) => setForm({ ...form, is_veg: e.target.checked })} /> Vegetarian
            <input type="checkbox" checked={form.is_available} onChange={(e) => setForm({ ...form, is_available: e.target.checked })} style={{ marginLeft: 20 }} /> Available
          </div>
          <label>Sizes &amp; extras — one per line, format <code>size:Name:modifier</code> or <code>extra:Name:modifier</code></label>
          <textarea rows="4" value={optionsText} onChange={(e) => setOptionsText(e.target.value)} placeholder={'size:Medium:100\nsize:Large:200\nextra:Extra Cheese:100'} />
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button className="btn btn-primary" type="submit">Save Dish</button>
            <button className="btn btn-ghost" type="button" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="table-wrap card">
        <table>
          <thead><tr><th>Dish</th><th>Category</th><th>Price</th><th>Spice</th><th>Prep</th><th>Available</th><th>Actions</th></tr></thead>
          <tbody>
            {dishes.map((d) => (
              <tr key={d.id}>
                <td><strong>{d.name}</strong><br /><span className="fine-print">{(d.options || []).map((o) => `${o.name} (+${formatPKR(o.price_modifier)})`).join(', ')}</span></td>
                <td>{d.category_name}</td>
                <td>{formatPKR(d.price)}</td>
                <td>{spicyLabel(d.spicy_level)}</td>
                <td>{d.prep_time_minutes} min</td>
                <td><button className="btn btn-outline btn-sm" onClick={() => toggle(d.id, d.is_available)}>{d.is_available ? 'Yes' : 'No'}</button></td>
                <td>
                  <button className="btn btn-outline btn-sm" onClick={() => startEdit(d)}>Edit</button>{' '}
                  <button className="btn btn-danger btn-sm" onClick={() => remove(d.id, d.name)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
