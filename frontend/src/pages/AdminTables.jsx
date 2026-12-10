import { useEffect, useState } from 'react'
import { getTables, createTable, updateTable, deleteTable } from '../services/dataService'
import { useRealtime } from '../realtime/RealtimeContext'
import StatusBadge from '../components/StatusBadge'

export default function AdminTables() {
  const { subscribe } = useRealtime()
  const [tables, setTables] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ table_number: '', capacity: 4, status: 'available' })

  async function load() { try { setTables(await getTables()) } catch (e) { setError(e.message) } }
  useEffect(() => { load() }, [])

  // Live table status: occupied / reserved / available changes arrive as they
  // happen (orders, reservations, manual status changes).
  useEffect(() => {
    const unsubCreated = subscribe('table:created', ({ table }) => {
      if (!table) return
      setTables((prev) => (prev.some((t) => String(t.id) === String(table.id)) ? prev : [...prev, table]))
    })
    const unsubUpdated = subscribe('table:updated', ({ table }) => {
      if (!table) return
      setTables((prev) => prev.map((t) => (String(t.id) === String(table.id) ? { ...t, ...table } : t)))
    })
    const unsubDeleted = subscribe('table:deleted', ({ table }) => {
      if (!table) return
      setTables((prev) => prev.filter((t) => String(t.id) !== String(table.id)))
    })
    return () => { unsubCreated(); unsubUpdated(); unsubDeleted() }
  }, [subscribe])

  async function submit(e) {
    e.preventDefault()
    setError(''); setNotice('')
    try {
      await createTable({ table_number: Number(form.table_number), capacity: Number(form.capacity), status: form.status })
      setNotice('Table created.'); setForm({ table_number: '', capacity: 4, status: 'available' }); load()
    } catch (err) { setError(err.message || 'Could not create table') }
  }
  async function changeStatus(t, status) {
    try { await updateTable(t.id, { status }); load() } catch (e) { setError(e.message) }
  }
  async function remove(t) {
    if (!window.confirm(`Delete Table ${t.table_number}?`)) return
    try { await deleteTable(t.id); setNotice('Table deleted.'); load() } catch (e) { setError(e.message) }
  }

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Table Management</h1>
      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice}</div>}
      <div className="table-grid" style={{ marginBottom: 20 }}>
        {tables.map((t) => (
          <div key={t.id} className={`table-tile ${t.status}`}>
            <strong>Table {t.table_number}</strong>
            <span>Seats {t.capacity}</span>
            <div style={{ margin: '8px 0' }}><StatusBadge status={t.status} /></div>
            <select value={t.status} onChange={(e) => changeStatus(t, e.target.value)}>
              <option value="available">available</option><option value="occupied">occupied</option><option value="reserved">reserved</option>
            </select>
            <button className="btn btn-danger btn-sm btn-block" onClick={() => remove(t)}>Delete</button>
          </div>
        ))}
      </div>
      <form className="card" onSubmit={submit} style={{ maxWidth: 520 }}>
        <h3>Add a table</h3>
        <div className="form-row-3">
          <div><label>Table number</label><input type="number" min="1" value={form.table_number} onChange={(e) => setForm({ ...form, table_number: e.target.value })} required /></div>
          <div><label>Capacity</label><input type="number" min="1" max="20" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} required /></div>
          <div><label>Status</label><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="available">available</option><option value="occupied">occupied</option><option value="reserved">reserved</option></select></div>
        </div>
        <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }}>Add Table</button>
      </form>
    </div>
  )
}
