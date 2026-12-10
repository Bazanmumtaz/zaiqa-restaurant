export function formatPKR(n) {
  const v = Number(n) || 0
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(v)
}
export function formatPKR2(n) {
  const v = Number(n) || 0
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)
}
export function formatNum(n) { return new Intl.NumberFormat('en-PK').format(Number(n) || 0) }
export function formatDate(d) {
  if (!d) return '—'
  const dt = new Date(d)
  if (isNaN(dt)) return String(d)
  return dt.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })
}
export function formatDateTime(d) {
  if (!d) return '—'
  const dt = new Date(d)
  if (isNaN(dt)) return String(d)
  return dt.toLocaleString('en-PK', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
export function formatDateISO(d) {
  const dt = d instanceof Date ? d : new Date(d)
  return dt.toISOString().slice(0, 10)
}
export function spicyLabel(level) {
  return ['Not spicy', 'Mild', 'Medium', 'Hot'][Number(level) || 0] || '—'
}
export function spicyChilli(level) { return '🌶'.repeat(Number(level) || 0) || '—' }
