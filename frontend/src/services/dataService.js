// Data layer: real API first, demo service fallback when API is unreachable.
// Every function returns the same shape in both modes.
import api from '../api/client'
import * as demo from './demoService'

const unwrap = (res) => res.data?.data ?? res.data
const noResponse = (e) => !e.response

// --- Menu ---
export async function getMenu(params = {}) {
  if (demo.isDemoMode()) return { items: demo.listMenu(params), total: demo.listMenu(params).length, page: 1, pages: 1 }
  try {
    const res = await api.get('/menu', { params })
    const body = res.data || {}
    const rows = body.data || []
    const pg = body.pagination || {}
    return { items: rows, total: pg.total ?? rows.length, page: pg.page ?? 1, pages: pg.totalPages ?? 1 }
  } catch (e) { if (noResponse(e)) { const items = demo.listMenu(params); return { items, total: items.length, page: 1, pages: 1 } } throw e }
}
export async function getDish(id) {
  if (demo.isDemoMode()) return demo.getDish(id)
  try { return unwrap(await api.get(`/menu/${id}`)) } catch (e) { if (noResponse(e)) return demo.getDish(id); throw e }
}
export async function getCategories() {
  if (demo.isDemoMode()) return demo.demoCategories.list()
  try { return unwrap(await api.get('/categories')) } catch (e) { if (noResponse(e)) return demo.demoCategories.list(); throw e }
}
export async function createCategory(d) {
  if (demo.isDemoMode()) return demo.demoCategories.create(d)
  try { return unwrap(await api.post('/categories', d)) } catch (e) { if (noResponse(e)) return demo.demoCategories.create(d); throw e }
}
export async function updateCategory(id, d) {
  if (demo.isDemoMode()) return demo.demoCategories.update(id, d)
  try { return unwrap(await api.put(`/categories/${id}`, d)) } catch (e) { if (noResponse(e)) return demo.demoCategories.update(id, d); throw e }
}
export async function deleteCategory(id) {
  if (demo.isDemoMode()) return demo.demoCategories.remove(id)
  try { await api.delete(`/categories/${id}`) } catch (e) { if (noResponse(e)) return demo.demoCategories.remove(id); throw e }
}
export async function saveDish(data, id) {
  if (demo.isDemoMode()) {
    if (id) { demo.demoMenu.update(id, data); return demo.getDish(id) }
    const created = demo.demoMenu.create({ ...data, is_available: data.is_available === false ? 0 : 1 })
    return demo.getDish(created.id)
  }
  try { return unwrap(id ? await api.put(`/menu/${id}`, data) : await api.post('/menu', data)) } catch (e) { if (noResponse(e)) return saveDish(data, id); throw e }
}
export async function deleteDish(id) {
  if (demo.isDemoMode()) return demo.demoMenu.remove(id)
  try { await api.delete(`/menu/${id}`) } catch (e) { if (noResponse(e)) return demo.demoMenu.remove(id); throw e }
}
export async function toggleDishAvailability(id, isAvailable) {
  if (demo.isDemoMode()) { demo.demoMenu.update(id, { is_available: isAvailable ? 1 : 0 }); return }
  try { await api.patch(`/menu/${id}/availability`, { is_available: isAvailable }) } catch (e) { if (noResponse(e)) { demo.demoMenu.update(id, { is_available: isAvailable ? 1 : 0 }); return } throw e }
}

// --- Cart ---
export async function getCart(userId) {
  if (demo.isDemoMode()) return demo.getCart(userId)
  try { return unwrap(await api.get('/cart')) } catch (e) { if (noResponse(e)) return demo.getCart(userId); throw e }
}
export async function addToCart(userId, data) {
  if (demo.isDemoMode()) return demo.addToCart(userId, data)
  try { return unwrap(await api.post('/cart', data)) } catch (e) { if (noResponse(e)) return demo.addToCart(userId, data); throw e }
}
export async function updateCartItem(userId, id, data) {
  if (demo.isDemoMode()) return demo.updateCartItem(userId, id, data)
  try { return unwrap(await api.put(`/cart/${id}`, data)) } catch (e) { if (noResponse(e)) return demo.updateCartItem(userId, id, data); throw e }
}
export async function removeCartItem(userId, id) {
  if (demo.isDemoMode()) return demo.removeCartItem(userId, id)
  try { await api.delete(`/cart/${id}`) } catch (e) { if (noResponse(e)) return demo.removeCartItem(userId, id); throw e }
}
export async function clearCart(userId) {
  if (demo.isDemoMode()) return demo.clearCart(userId)
  try { await api.delete('/cart') } catch (e) { if (noResponse(e)) return demo.clearCart(userId); throw e }
}

// --- Orders ---
export async function getOrders(user, params = {}) {
  if (demo.isDemoMode()) return demo.listOrders(user, params)
  try { return unwrap(await api.get('/orders', { params })) } catch (e) { if (noResponse(e)) return demo.listOrders(user, params); throw e }
}
export async function getOrder(user, id) {
  if (demo.isDemoMode()) return demo.getOrder(id)
  try { return unwrap(await api.get(`/orders/${id}`)) } catch (e) { if (noResponse(e)) return demo.getOrder(id); throw e }
}
export async function placeOrder(user, data) {
  if (demo.isDemoMode()) return demo.placeOrder(user, data)
  try { return unwrap(await api.post('/orders', data)) } catch (e) { if (noResponse(e)) return demo.placeOrder(user, data); throw e }
}
export async function advanceOrder(user, id, status) {
  if (demo.isDemoMode()) return demo.advanceOrderStatus(id, status, user)
  try { return unwrap(await api.patch(`/orders/${id}/status`, { status })) } catch (e) { if (noResponse(e)) return demo.advanceOrderStatus(id, status, user); throw e }
}
export async function cancelOrder(user, id) {
  if (demo.isDemoMode()) return demo.advanceOrderStatus(id, 'cancelled', user)
  try { return unwrap(await api.post(`/orders/${id}/cancel`)) } catch (e) { if (noResponse(e)) return demo.advanceOrderStatus(id, 'cancelled', user); throw e }
}
export async function validateCoupon(code) {
  if (demo.isDemoMode()) {
    const c = demo.getState().coupons.find((x) => x.code === code && x.is_active)
    if (!c) throw new Error('Invalid or inactive coupon code')
    return c
  }
  try { return unwrap(await api.get('/orders/coupons/validate', { params: { code } })) } catch (e) { if (noResponse(e)) return validateCoupon(code); throw e }
}

// --- Tables & reservations ---
export async function getTables() {
  if (demo.isDemoMode()) return demo.demoTables.list()
  try { return unwrap(await api.get('/tables')) } catch (e) { if (noResponse(e)) return demo.demoTables.list(); throw e }
}
export async function createTable(d) {
  if (demo.isDemoMode()) return demo.demoTables.create(d)
  try { return unwrap(await api.post('/tables', d)) } catch (e) { if (noResponse(e)) return demo.demoTables.create(d); throw e }
}
export async function updateTable(id, d) {
  if (demo.isDemoMode()) return demo.demoTables.update(id, d)
  try { return unwrap(await api.put(`/tables/${id}`, d)) } catch (e) { if (noResponse(e)) return demo.demoTables.update(id, d); throw e }
}
export async function deleteTable(id) {
  if (demo.isDemoMode()) return demo.demoTables.remove(id)
  try { await api.delete(`/tables/${id}`) } catch (e) { if (noResponse(e)) return demo.demoTables.remove(id); throw e }
}
export async function getReservations(user, params = {}) {
  if (demo.isDemoMode()) return demo.listReservations(user, params)
  try { return unwrap(await api.get('/reservations', { params })) } catch (e) { if (noResponse(e)) return demo.listReservations(user, params); throw e }
}
export async function createReservation(user, data) {
  if (demo.isDemoMode()) return demo.createReservation(user, data)
  try { return unwrap(await api.post('/reservations', data)) } catch (e) { if (noResponse(e)) return demo.createReservation(user, data); throw e }
}
export async function updateReservationStatus(user, id, status) {
  if (demo.isDemoMode()) return demo.updateReservationStatus(id, status, user)
  try { return unwrap(await api.patch(`/reservations/${id}/status`, { status })) } catch (e) { if (noResponse(e)) return demo.updateReservationStatus(id, status, user); throw e }
}

// --- Ingredients ---
export async function getIngredients(lowStockOnly) {
  if (demo.isDemoMode()) { const list = demo.demoIngredients.list(); return lowStockOnly ? list.filter((i) => Number(i.stock_qty) <= Number(i.reorder_level)) : list }
  try { return unwrap(await api.get('/ingredients', { params: lowStockOnly ? { low_stock: true } : {} })) } catch (e) { if (noResponse(e)) { const list = demo.demoIngredients.list(); return lowStockOnly ? list.filter((i) => Number(i.stock_qty) <= Number(i.reorder_level)) : list } throw e }
}
export async function getIngredient(id) {
  if (demo.isDemoMode()) { const ing = demo.demoIngredients.list().find((i) => String(i.id) === String(id)); return { ...ing, movements: demo.getState().stockMovements.filter((m) => Number(m.ingredient_id) === Number(id)) } }
  try { return unwrap(await api.get(`/ingredients/${id}`)) } catch (e) { if (noResponse(e)) return getIngredient(id); throw e }
}
export async function saveIngredient(data, id) {
  if (demo.isDemoMode()) return id ? demo.demoIngredients.update(id, data) : demo.demoIngredients.create(data)
  try { return unwrap(id ? await api.put(`/ingredients/${id}`, data) : await api.post('/ingredients', data)) } catch (e) { if (noResponse(e)) return saveIngredient(data, id); throw e }
}
export async function deleteIngredient(id) {
  if (demo.isDemoMode()) return demo.demoIngredients.remove(id)
  try { await api.delete(`/ingredients/${id}`) } catch (e) { if (noResponse(e)) return demo.demoIngredients.remove(id); throw e }
}
export async function adjustStock(user, id, data) {
  if (demo.isDemoMode()) return demo.adjustStock(id, data, user)
  try { return unwrap(await api.post(`/ingredients/${id}/stock`, data)) } catch (e) { if (noResponse(e)) return demo.adjustStock(id, data, user); throw e }
}
export async function getStockMovements() {
  if (demo.isDemoMode()) return demo.getState().stockMovements
  try { return unwrap(await api.get('/ingredients/movements/all')) } catch (e) { if (noResponse(e)) return demo.getState().stockMovements; throw e }
}

// --- Staff & customers ---
export async function getStaff() {
  if (demo.isDemoMode()) return demo.getState().users.filter((u) => ['staff', 'admin'].includes(u.role))
  try { return unwrap(await api.get('/staff')) } catch (e) { if (noResponse(e)) return demo.getState().users.filter((u) => ['staff', 'admin'].includes(u.role)); throw e }
}
export async function createStaff(data) {
  if (demo.isDemoMode()) return demo.demoStaff.create({ ...data, is_active: 1 })
  try { return unwrap(await api.post('/staff', data)) } catch (e) { if (noResponse(e)) return demo.demoStaff.create({ ...data, is_active: 1 }); throw e }
}
export async function toggleStaffActive(id, isActive) {
  if (demo.isDemoMode()) { demo.demoStaff.update(id, { is_active: isActive ? 1 : 0 }); return }
  try { await api.patch(`/staff/${id}/active`, { is_active: isActive }) } catch (e) { if (noResponse(e)) { demo.demoStaff.update(id, { is_active: isActive ? 1 : 0 }); return } throw e }
}
export async function deleteStaff(id) {
  if (demo.isDemoMode()) return demo.demoStaff.remove(id)
  try { await api.delete(`/staff/${id}`) } catch (e) { if (noResponse(e)) return demo.demoStaff.remove(id); throw e }
}
export async function getCustomers() {
  if (demo.isDemoMode()) {
    const s = demo.getState()
    return s.users.filter((u) => u.role === 'customer').map((u) => {
      const orders = s.orders.filter((o) => o.user_id === u.id)
      return { ...u, order_count: orders.length, lifetime_spend: orders.filter((o) => o.status !== 'cancelled').reduce((a, o) => a + Number(o.total || 0), 0), last_order_at: orders[0]?.created_at || null }
    })
  }
  try { return unwrap(await api.get('/staff/customers')) } catch (e) { if (noResponse(e)) return getCustomers(); throw e }
}
export async function getCustomerDetail(id) {
  if (demo.isDemoMode()) {
    const s = demo.getState()
    const user = s.users.find((u) => String(u.id) === String(id))
    return { user, orders: s.orders.filter((o) => String(o.user_id) === String(id)).map(demo.enrichOrder), reservations: s.reservations.filter((r) => String(r.user_id) === String(id)) }
  }
  try { return unwrap(await api.get(`/staff/customers/${id}`)) } catch (e) { if (noResponse(e)) return getCustomerDetail(id); throw e }
}

// --- Dashboard & reports ---
export async function getDashboard() {
  if (demo.isDemoMode()) return demo.computeDashboard()
  try { return unwrap(await api.get('/dashboard')) } catch (e) { if (noResponse(e)) return demo.computeDashboard(); throw e }
}
export async function getDailyReport(date) {
  if (demo.isDemoMode()) return demo.dailyReport(date)
  try { return unwrap(await api.get('/reports/daily', { params: { date } })) } catch (e) { if (noResponse(e)) return demo.dailyReport(date); throw e }
}
export async function getRangeReport(from, to) {
  if (demo.isDemoMode()) {
    const s = demo.getState()
    const rows = s.orders.filter((o) => String(o.created_at).slice(0, 10) >= from && String(o.created_at).slice(0, 10) <= to)
    const live = rows.filter((o) => o.status !== 'cancelled')
    const dayMap = {}
    live.forEach((o) => { const d = String(o.created_at).slice(0, 10); dayMap[d] = dayMap[d] || { date: d, orders: 0, revenue: 0 }; dayMap[d].orders += 1; dayMap[d].revenue += Number(o.total || 0) })
    const byCategory = {}
    live.forEach((o) => (o.items || []).forEach((i) => { const d = demo.dishById(i.menu_item_id); const cat = demo.categoryById(d?.category_id)?.name || 'Other'; byCategory[cat] = byCategory[cat] || { category: cat, qty: 0, revenue: 0 }; byCategory[cat].qty += i.quantity; byCategory[cat].revenue += Number(i.line_total || 0) }))
    const byPayment = {}
    live.forEach((o) => { byPayment[o.payment_method] = byPayment[o.payment_method] || { payment_method: o.payment_method, orders: 0, revenue: 0 }; byPayment[o.payment_method].orders += 1; byPayment[o.payment_method].revenue += Number(o.total || 0) })
    return { from, to, summary: { orders: rows.length, revenue: live.reduce((a, o) => a + Number(o.total || 0), 0), avg_order_value: live.length ? live.reduce((a, o) => a + Number(o.total || 0), 0) / live.length : 0 }, daily: Object.values(dayMap).sort((a, b) => a.date.localeCompare(b.date)), byCategory: Object.values(byCategory).sort((a, b) => b.revenue - a.revenue), byPayment: Object.values(byPayment) }
  }
  try { return unwrap(await api.get('/reports/range', { params: { from, to } })) } catch (e) { if (noResponse(e)) return getRangeReport(from, to); throw e }
}
export async function exportReportCSV(from, to) {
  if (demo.isDemoMode()) { demo.downloadCSV(demo.exportOrdersCSV(from, to), `restaurant-sales-${from}-to-${to}.csv`); return }
  const res = await api.get('/reports/export', { params: { from, to }, responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a'); a.href = url; a.download = `restaurant-sales-${from}-to-${to}.csv`; a.click(); URL.revokeObjectURL(url)
}
