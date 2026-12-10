import { useEffect, useState } from 'react'
import { getStaff, createStaff, toggleStaffActive, deleteStaff, getCustomers, getCustomerDetail } from '../services/dataService'
import { formatPKR, formatDateTime } from '../utils/format'

export default function AdminStaff() {
  const [staff, setStaff] = useState([])
  const [customers, setCustomers] = useState([])
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'staff', phone: '' })

  async function load() {
    try { setStaff(await getStaff()); setCustomers(await getCustomers()) } catch (e) { setError(e.message) }
  }
  useEffect(() => { load() }, [])

  async function submit(e) {
    e.preventDefault()
    setError(''); setNotice('')
    try {
      await createStaff(form)
      setNotice(`Staff account created for ${form.name}.`)
      setForm({ name: '', email: '', password: '', role: 'staff', phone: '' }); load()
    } catch (err) { setError(err.message || 'Could not create staff account') }
  }
  async function toggle(id, current) {
    try { await toggleStaffActive(id, !current); load() } catch (e) { setError(e.message) }
  }
  async function remove(id, name) {
    if (!window.confirm(`Delete staff account "${name}"?`)) return
    try { await deleteStaff(id); setNotice('Staff account deleted.'); load() } catch (e) { setError(e.message) }
  }
  async function showCustomer(id) {
    try { setDetail(await getCustomerDetail(id)) } catch (e) { setError(e.message) }
  }

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Staff &amp; Customers</h1>
      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice}</div>}

      <div className="grid-2">
        <div className="card">
          <h3>Staff &amp; admins</h3>
          <table><thead><tr><th>Name</th><th>Role</th><th>Active</th><th>Actions</th></tr></thead>
          <tbody>{staff.map((s) => (
            <tr key={s.id}><td><strong>{s.name}</strong><br /><span className="fine-print">{s.email}</span></td><td>{s.role}</td>
            <td><button className="btn btn-outline btn-sm" onClick={() => toggle(s.id, s.is_active)}>{s.is_active ? 'Yes' : 'No'}</button></td>
            <td><button className="btn btn-danger btn-sm" onClick={() => remove(s.id, s.name)}>Delete</button></td></tr>
          ))}</tbody></table>
          <form onSubmit={submit} style={{ marginTop: 18 }}>
            <h3>Create staff account</h3>
            <label>Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <label>Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            <label>Password (min 6 characters)</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
            <div className="form-row">
              <div><label>Role</label><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="staff">Staff (kitchen / waiter)</option><option value="admin">Admin (owner / manager)</option></select></div>
              <div><label>Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            </div>
            <button className="btn btn-primary" type="submit" style={{ marginTop: 12 }}>Create Staff Account</button>
          </form>
        </div>

        <div className="card">
          <h3>Customers</h3>
          <table><thead><tr><th>Customer</th><th>Orders</th><th>Lifetime spend</th><th></th></tr></thead>
          <tbody>{customers.map((c) => (
            <tr key={c.id}><td><strong>{c.name}</strong><br /><span className="fine-print">{c.email}</span></td><td>{c.order_count}</td><td>{formatPKR(c.lifetime_spend)}</td>
            <td><button className="btn btn-outline btn-sm" onClick={() => showCustomer(c.id)}>History</button></td></tr>
          ))}</tbody></table>
          {detail && (
            <div style={{ marginTop: 16 }}>
              <h3>Order history — {detail.user?.name}</h3>
              <p className="fine-print">{detail.user?.email} · {detail.user?.phone} · {detail.user?.address}</p>
              {(detail.orders || []).length === 0 ? <p className="fine-print">No orders yet.</p> : (
                <table><thead><tr><th>Order</th><th>Date</th><th>Type</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>{detail.orders.map((o) => <tr key={o.id}><td>{o.order_number}</td><td>{formatDateTime(o.created_at)}</td><td>{o.order_type}</td><td>{formatPKR(o.total)}</td><td>{o.status}</td></tr>)}</tbody></table>
              )}
              <button className="btn btn-ghost btn-sm" onClick={() => setDetail(null)}>Close</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
