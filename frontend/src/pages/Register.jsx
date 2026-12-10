import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', address: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      await register(form.name.trim(), form.email.trim(), form.password, form.phone.trim(), form.address.trim())
      navigate('/')
    } catch (err) { setError(err.message || 'Registration failed') }
    finally { setBusy(false) }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="brand-mark">Z</div>
        <h1>Create your account</h1>
        <p className="fine-print">Customer accounts only — staff accounts are created by the admin.</p>
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={submit}>
          <label>Full name</label>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <label>Email</label>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <label>Password (min 6 characters)</label>
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
          <label>Phone</label>
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="03xx-xxxxxxx" />
          <label>Delivery address</label>
          <textarea rows="2" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="House, street, area, city" />
          <button className="btn btn-primary btn-block" type="submit" disabled={busy} style={{ marginTop: 18 }}>{busy ? 'Creating account…' : 'Register'}</button>
        </form>
        <p style={{ marginTop: 14 }}>Already have an account? <Link to="/login">Log in</Link></p>
      </div>
    </div>
  )
}
