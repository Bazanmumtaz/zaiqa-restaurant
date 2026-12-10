import { useEffect, useState } from 'react'
import { getIngredients, saveIngredient, deleteIngredient, adjustStock, getStockMovements } from '../services/dataService'
import { useAuth } from '../context/AuthContext'
import { formatDateTime } from '../utils/format'

export default function AdminIngredients() {
  const { user } = useAuth()
  const [list, setList] = useState([])
  const [movements, setMovements] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showLowOnly, setShowLowOnly] = useState(false)
  const [form, setForm] = useState({ name: '', unit: 'kg', stock_qty: '', reorder_level: '', cost_per_unit: '' })
  const [editing, setEditing] = useState(null)
  const [stockForm, setStockForm] = useState({ id: '', type: 'in', quantity: '', reason: '' })

  async function load() {
    try {
      setList(await getIngredients(showLowOnly))
      setMovements(await getStockMovements())
    } catch (e) { setError(e.message) }
  }
  useEffect(() => { load() }, [showLowOnly]) // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e) {
    e.preventDefault()
    setError(''); setNotice('')
    try {
      const payload = { name: form.name.trim(), unit: form.unit.trim(), stock_qty: Number(form.stock_qty || 0), reorder_level: Number(form.reorder_level || 0), cost_per_unit: Number(form.cost_per_unit || 0) }
      await saveIngredient(payload, editing)
      setNotice(editing ? 'Ingredient updated.' : 'Ingredient created.')
      setForm({ name: '', unit: 'kg', stock_qty: '', reorder_level: '', cost_per_unit: '' }); setEditing(null); load()
    } catch (err) { setError(err.message || 'Could not save ingredient') }
  }
  async function remove(id, name) {
    if (!window.confirm(`Delete ingredient "${name}"?`)) return
    try { await deleteIngredient(id); setNotice('Ingredient deleted.'); load() } catch (e) { setError(e.message) }
  }
  async function submitStock(e) {
    e.preventDefault()
    setError(''); setNotice('')
    try {
      await adjustStock(user, stockForm.id, { type: stockForm.type, quantity: Number(stockForm.quantity), reason: stockForm.reason })
      setNotice('Stock movement recorded.')
      setStockForm({ id: '', type: 'in', quantity: '', reason: '' }); load()
    } catch (err) { setError(err.message || 'Could not record stock movement') }
  }

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Ingredients &amp; Stock</h1>
      <p className="fine-print">Recipe consumption is implemented: every order decrements the ingredients in its dishes' recipes (see dish_ingredients), and rejects the order if stock is insufficient. Stock-in/out and manual adjustments are logged below.</p>
      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice}</div>}
      <label className="checkbox-row"><input type="checkbox" checked={showLowOnly} onChange={(e) => setShowLowOnly(e.target.checked)} /> Show low-stock only (stock at or below reorder level)</label>

      <div className="table-wrap card">
        <table>
          <thead><tr><th>Ingredient</th><th>Unit</th><th>Stock</th><th>Reorder level</th><th>Cost / unit (PKR)</th><th>Actions</th></tr></thead>
          <tbody>
            {list.map((i) => (
              <tr key={i.id} style={Number(i.stock_qty) <= Number(i.reorder_level) ? { background: '#FEF2F2' } : {}}>
                <td><strong>{i.name}</strong>{Number(i.stock_qty) <= Number(i.reorder_level) && <span className="low-stock"> — LOW STOCK</span>}</td>
                <td>{i.unit}</td>
                <td>{Number(i.stock_qty)} {i.unit}</td>
                <td>{Number(i.reorder_level)} {i.unit}</td>
                <td>{Number(i.cost_per_unit).toLocaleString('en-PK')}</td>
                <td>
                  <button className="btn btn-outline btn-sm" onClick={() => { setEditing(i.id); setForm({ name: i.name, unit: i.unit, stock_qty: i.stock_qty, reorder_level: i.reorder_level, cost_per_unit: i.cost_per_unit }) }}>Edit</button>{' '}
                  <button className="btn btn-danger btn-sm" onClick={() => remove(i.id, i.name)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid-2">
        <form className="card" onSubmit={submit}>
          <h3>{editing ? 'Edit ingredient' : 'Add ingredient'}</h3>
          <label>Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <div className="form-row">
            <div><label>Unit</label><input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="kg, litre, pcs" required /></div>
            <div><label>Cost per unit (PKR)</label><input type="number" min="0" step="0.01" value={form.cost_per_unit} onChange={(e) => setForm({ ...form, cost_per_unit: e.target.value })} /></div>
          </div>
          <div className="form-row">
            <div><label>Stock qty</label><input type="number" min="0" step="0.01" value={form.stock_qty} onChange={(e) => setForm({ ...form, stock_qty: e.target.value })} /></div>
            <div><label>Reorder level</label><input type="number" min="0" step="0.01" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} /></div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button className="btn btn-primary" type="submit">{editing ? 'Update' : 'Add Ingredient'}</button>
            {editing && <button className="btn btn-ghost" type="button" onClick={() => { setEditing(null); setForm({ name: '', unit: 'kg', stock_qty: '', reorder_level: '', cost_per_unit: '' }) }}>Cancel</button>}
          </div>
        </form>

        <form className="card" onSubmit={submitStock}>
          <h3>Record stock movement</h3>
          <label>Ingredient</label>
          <select value={stockForm.id} onChange={(e) => setStockForm({ ...stockForm, id: e.target.value })} required>
            <option value="">Select…</option>
            {list.map((i) => <option key={i.id} value={i.id}>{i.name} ({Number(i.stock_qty)} {i.unit} in stock)</option>)}
          </select>
          <div className="form-row">
            <div><label>Type</label><select value={stockForm.type} onChange={(e) => setStockForm({ ...stockForm, type: e.target.value })}>
              <option value="in">Stock in (delivery)</option><option value="out">Stock out (usage / waste)</option><option value="adjustment">Adjustment (set absolute stock)</option>
            </select></div>
            <div><label>Quantity {stockForm.type === 'adjustment' ? '(new total stock)' : ''}</label><input type="number" min="0.01" step="0.01" value={stockForm.quantity} onChange={(e) => setStockForm({ ...stockForm, quantity: e.target.value })} required /></div>
          </div>
          <label>Reason</label><input value={stockForm.reason} onChange={(e) => setStockForm({ ...stockForm, reason: e.target.value })} placeholder="e.g. Weekly supplier delivery" />
          <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }}>Record Movement</button>
        </form>
      </div>

      <div className="card">
        <h3>Recent stock movements</h3>
        {movements.length === 0 ? <p className="fine-print">No movements recorded yet.</p> : (
          <table><thead><tr><th>Date</th><th>Ingredient</th><th>Type</th><th>Qty</th><th>Reason</th><th>By</th></tr></thead>
          <tbody>{movements.slice(0, 20).map((m) => <tr key={m.id}><td>{formatDateTime(m.created_at)}</td><td>{m.ingredient_name}</td><td>{m.type}</td><td>{Number(m.quantity)}</td><td>{m.reason || '—'}</td><td>{m.user_name || '—'}</td></tr>)}</tbody></table>
        )}
      </div>
    </div>
  )
}
