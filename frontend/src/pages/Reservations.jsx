import { useEffect, useState } from 'react'
import { getReservations, createReservation, updateReservationStatus, getTables } from '../services/dataService'
import { useAuth } from '../context/AuthContext'
import { formatDate, formatDateISO } from '../utils/format'
import StatusBadge from '../components/StatusBadge'

const SLOTS = ['12:00', '13:00', '14:00', '15:00', '18:00', '19:00', '20:00', '21:00', '22:00']

export default function Reservations() {
  const { user } = useAuth()
  const [list, setList] = useState([])
  const [tables, setTables] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ table_id: '', reservation_date: formatDateISO(new Date(Date.now() + 86400000)), time_slot: '19:00', guests: 2, notes: '' })

  async function load() {
    try { setList(await getReservations(user)) } catch (e) { setError(e.message) }
  }
  useEffect(() => { load(); getTables().then(setTables).catch(() => setTables([])) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e) {
    e.preventDefault()
    setError(''); setNotice('')
    try {
      await createReservation(user, { ...form, table_id: Number(form.table_id), guests: Number(form.guests) })
      setNotice('Reservation requested — the restaurant will confirm it shortly.')
      load()
    } catch (err) { setError(err.message || 'Could not book the table') }
  }
  async function cancel(id) {
    if (!window.confirm('Cancel this reservation?')) return
    try { await updateReservationStatus(user, id, 'cancelled'); setNotice('Reservation cancelled.'); load() } catch (e) { setError(e.message) }
  }

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Book a Table</h1>
      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice}</div>}
      <div className="grid-2">
        <div className="card">
          <h3>New reservation</h3>
          <form onSubmit={submit}>
            <label>Table</label>
            <select value={form.table_id} onChange={(e) => setForm({ ...form, table_id: e.target.value })} required>
              <option value="">Select a table…</option>
              {tables.map((t) => <option key={t.id} value={t.id}>Table {t.table_number} — seats {t.capacity} ({t.status})</option>)}
            </select>
            <div className="form-row">
              <div><label>Date</label><input type="date" value={form.reservation_date} min={formatDateISO(new Date())} onChange={(e) => setForm({ ...form, reservation_date: e.target.value })} required /></div>
              <div><label>Time slot</label><select value={form.time_slot} onChange={(e) => setForm({ ...form, time_slot: e.target.value })}>{SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <label>Guests</label>
            <input type="number" min="1" max="20" value={form.guests} onChange={(e) => setForm({ ...form, guests: e.target.value })} required />
            <label>Notes (optional)</label>
            <textarea rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Birthday, window seat, wheelchair access…" />
            <button className="btn btn-primary btn-block" type="submit" style={{ marginTop: 14 }}>Request Reservation</button>
            <p className="fine-print">A table cannot be double-booked: the same table, date and time slot can only have one pending/confirmed reservation.</p>
          </form>
        </div>
        <div className="card">
          <h3>My reservations</h3>
          {list.length === 0 ? <p className="fine-print">No reservations yet.</p> : (
            <table>
              <thead><tr><th>Date</th><th>Time</th><th>Table</th><th>Guests</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id}>
                    <td>{formatDate(r.reservation_date)}</td>
                    <td>{String(r.time_slot).slice(0, 5)}</td>
                    <td>Table {r.table_number}</td>
                    <td>{r.guests}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>{['pending', 'confirmed'].includes(r.status) && <button className="btn btn-danger btn-sm" onClick={() => cancel(r.id)}>Cancel</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
