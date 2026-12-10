import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { getDailyReport, getRangeReport, exportReportCSV } from '../services/dataService'
import { formatPKR, formatDate, formatDateISO } from '../utils/format'

const COLORS = ['#B91C1C', '#F59E0B', '#7C3AED', '#047857', '#1D4ED8']

export default function AdminReports() {
  const today = formatDateISO(new Date())
  const [date, setDate] = useState(today)
  const [from, setFrom] = useState(formatDateISO(new Date(Date.now() - 13 * 86400000)))
  const [to, setTo] = useState(today)
  const [daily, setDaily] = useState(null)
  const [range, setRange] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => { getDailyReport(date).then(setDaily).catch((e) => setError(e.message)) }, [date])
  useEffect(() => { getRangeReport(from, to).then(setRange).catch((e) => setError(e.message)) }, [from, to])

  async function exportCsv() {
    setError(''); setNotice('')
    try { await exportReportCSV(from, to); setNotice(`CSV exported for ${from} to ${to}.`) } catch (e) { setError(e.message || 'Export failed') }
  }

  return (
    <div>
      <h1 className="section-title" style={{ marginTop: 0 }}>Sales Reports</h1>
      {error && <div className="error-box">{error}</div>}
      {notice && <div className="success-box">{notice}</div>}

      <div className="card">
        <h3>Daily sales — <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: 180, display: 'inline-block' }} /></h3>
        {daily && (
          <>
            <div className="stat-grid">
              <div className="stat-card"><div className="stat-label">Revenue ({formatDate(date)})</div><div className="stat-value">{formatPKR(daily.summary.revenue)}</div><div className="stat-sub">{daily.summary.orders} order(s)</div></div>
              <div className="stat-card"><div className="stat-label">Avg order value</div><div className="stat-value">{formatPKR(daily.summary.avg_order_value)}</div></div>
              <div className="stat-card"><div className="stat-label">Tax collected</div><div className="stat-value">{formatPKR(daily.summary.tax)}</div><div className="stat-sub">Delivery fees {formatPKR(daily.summary.delivery_fees)} · Discounts {formatPKR(daily.summary.discounts)}</div></div>
            </div>
            <div className="grid-2">
              <div>
                <h3>By category</h3>
                {daily.byCategory.length === 0 ? <p className="fine-print">No sales this day.</p> : (
                  <table><thead><tr><th>Category</th><th>Qty</th><th>Revenue</th></tr></thead>
                  <tbody>{daily.byCategory.map((c) => <tr key={c.category}><td>{c.category}</td><td>{c.qty}</td><td>{formatPKR(c.revenue)}</td></tr>)}</tbody></table>
                )}
              </div>
              <div>
                <h3>By payment method</h3>
                {daily.byPayment.length === 0 ? <p className="fine-print">No sales this day.</p> : (
                  <table><thead><tr><th>Method</th><th>Orders</th><th>Revenue</th></tr></thead>
                  <tbody>{daily.byPayment.map((p) => <tr key={p.payment_method}><td>{p.payment_method}</td><td>{p.orders}</td><td>{formatPKR(p.revenue)}</td></tr>)}</tbody></table>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="card">
        <h3>Period report</h3>
        <div className="form-row" style={{ maxWidth: 520 }}>
          <div><label>From</label><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div><label>To</label><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        </div>
        <button className="btn btn-primary" onClick={exportCsv} style={{ margin: '12px 0' }}>Export CSV ({from} → {to})</button>
        {range && (
          <>
            <p><strong>Revenue:</strong> {formatPKR(range.summary.revenue)} · <strong>Orders:</strong> {range.summary.orders} · <strong>Avg order:</strong> {formatPKR(range.summary.avg_order_value)}</p>
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={range.daily || []}>
                  <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatPKR(v)} />
                  <Bar dataKey="revenue" fill="#B91C1C" name="Revenue (PKR)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid-2" style={{ marginTop: 16 }}>
              <div>
                <h3>By category</h3>
                {range.byCategory.length === 0 ? <p className="fine-print">No sales in this period.</p> : (
                  <table><thead><tr><th>Category</th><th>Qty</th><th>Revenue</th></tr></thead>
                  <tbody>{range.byCategory.map((c) => <tr key={c.category}><td>{c.category}</td><td>{c.qty}</td><td>{formatPKR(c.revenue)}</td></tr>)}</tbody></table>
                )}
              </div>
              <div>
                <h3>By payment method</h3>
                {range.byPayment.length === 0 ? <p className="fine-print">No sales in this period.</p> : (
                  <div className="chart-box" style={{ height: 200 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={range.byPayment} dataKey="revenue" nameKey="payment_method" cx="50%" cy="50%" outerRadius={70} label={({ payment_method, revenue }) => `${payment_method}: ${formatPKR(revenue)}`}>
                          {range.byPayment.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v) => formatPKR(v)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
