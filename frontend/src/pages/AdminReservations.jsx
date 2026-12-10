import { useEffect, useState } from 'react'
import { getReservations, updateReservationStatus } from '../services/dataService'
import { useAuth } from '../context/AuthContext'
import { useRealtime } from '../realtime/RealtimeContext'
import { formatDate, formatDateISO } from '../utils/format'
import StatusBadge from '../components/StatusBadge'

export default function AdminReservations() {
  const { user } = useAuth()
  const { subscribe } = useRealtime()
  const [list, setList] = useState([])
  const [date, setDate] = useState(formatDateISO(new Date()))
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function load() {
    try { setList(await getReservations(user, { ...(status ? { status } : {}) })) } catch (e) { setError(e.message) }
  }
  useEffect(() => { load() }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Live: new reservations appear and status changes patch in place.
  useEffect(() => {
    const unsubCreated = subscribe('reservation:created', ({ reservation }) => {
      if (!reservation) return
      setList((prev) => (prev.some((r) => String(r.id) === String(reservation.id)) ? prev : [reservation, ...prev]))
    })
    const unsubUpdated = subscribe('reservation:updated', ({ reservation }) => {
      if (!reservation) return
      setList((prev) => prev.map((r) => (String(r.id) === String(reservation.id) ? { ...r, ...reservation } : r)))
    })
    return () => { unsubCreated(); unsubUpdated() }
  }, [subscribe])

  async function change(id, next) {
    setError(''); setNotice('')
    try { await updateReservationStatus(user, id, next); setNotice(`Reservation ${next}.`); load() } catch (e) { setError(e.message) }
  }

  const shown = date ? list.filter((r) => r.reservation_date === date) : list

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Reservations</h1>
      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice}</div>}
      <div className="filters" style={{ gridTemplateColumns: '1fr 1fr 2fr' }}>
        <div><label>Date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label>Status</label><select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option><option value="pending">pending</option><option value="confirmed">confirmed</option><option value="cancelled">cancelled</option><option value="completed">completed</option>
        </select></div>
        <div><label>&nbsp;</label><button className="btn btn-outline" onClick={() => setDate('')}>Show all dates</button></div>
      </div>
      {shown.length === 0 ? <p className="empty-note">No reservations for this filter.</p> : (
        <div className="table-wrap card">
          <table>
            <thead><tr><th>Date</th><th>Time</th><th>Table</th><th>Customer</th><th>Guests</th><th>Notes</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td>{formatDate(r.reservation_date)}</td>
                  <td>{String(r.time_slot).slice(0, 5)}</td>
                  <td>Table {r.table_number}</td>
                  <td>{r.customer_name}<br /><span className="fine-print">{r.customer_phone}</span></td>
                  <td>{r.guests}</td>
                  <td>{r.notes || '—'}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td>
                    {r.status === 'pending' && <button className="btn btn-primary btn-sm" onClick={() => change(r.id, 'confirmed')}>Confirm</button>}{' '}
                    {['pending', 'confirmed'].includes(r.status) && <button className="btn btn-danger btn-sm" onClick={() => change(r.id, 'cancelled')}>Cancel</button>}{' '}
                    {r.status === 'confirmed' && <button className="btn btn-outline btn-sm" onClick={() => change(r.id, 'completed')}>Complete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
