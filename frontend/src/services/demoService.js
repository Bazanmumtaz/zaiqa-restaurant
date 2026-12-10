// Demo Mode store: localStorage seed, same shapes as the real API.
import { seedState } from '../data/demoData'

const KEY = 'zaiqa_demo'
export const DEMO_KEY = KEY

export function isDemoMode() { return localStorage.getItem('zaiqa_demo_mode') === '1' }
export function enableDemoMode() { localStorage.setItem('zaiqa_demo_mode', '1'); if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify(seedState())) }
export function disableDemoMode() { localStorage.removeItem('zaiqa_demo_mode') }
export function resetDemo() { localStorage.setItem(KEY, JSON.stringify(seedState())) }

export function getState() {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) } catch { /* reseed below */ }
  const s = seedState()
  localStorage.setItem(KEY, JSON.stringify(s))
  return s
}
function save(state) { localStorage.setItem(KEY, JSON.stringify(state)); return state }
const uid = (p) => `${p}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

// --- Pricing (mirrors backend/src/utils/calculations.js) ---
export const DELIVERY_FEE = 150
export const FREE_DELIVERY_THRESHOLD = 2000
export const TAX_RATE = 0.05
export function lineUnitPrice(basePrice, sizeModifier, extras) {
  let t = Number(basePrice || 0) + Number(sizeModifier || 0)
  for (const e of extras || []) t += Number(e?.price_modifier || 0)
  return Math.round((t + Number.EPSILON) * 100) / 100
}
export function computeOrderTotals(items, orderType, coupon) {
  let subtotal = 0
  for (const it of items || []) subtotal += Number(it.unit_price || 0) * Math.max(0, Math.floor(Number(it.quantity || 0)))
  subtotal = Math.round(subtotal * 100) / 100
  let discount = 0
  if (coupon && Number(coupon.discount_percent) > 0 && subtotal >= Number(coupon.min_order || 0)) {
    discount = Math.round((subtotal * Number(coupon.discount_percent)) / 100 * 100) / 100
    if (discount > subtotal) discount = subtotal
  }
  const after = Math.round((subtotal - discount) * 100) / 100
  const deliveryFee = orderType === 'delivery' && after < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0
  const tax = Math.round(after * TAX_RATE * 100) / 100
  return { subtotal, discount, delivery_fee: deliveryFee, tax, total: Math.round((after + deliveryFee + tax) * 100) / 100 }
}
export const ORDER_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'], confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'], ready: ['delivered', 'completed'],
  delivered: ['completed'], completed: [], cancelled: [],
}
export function isValidStatusTransition(from, to) { return (ORDER_TRANSITIONS[from] || []).includes(to) }
export function isDoubleBooking(existing, tableId, date, timeSlot) {
  return (existing || []).some((r) => Number(r.table_id) === Number(tableId)
    && String(r.reservation_date).slice(0, 10) === String(date).slice(0, 10)
    && String(r.time_slot).slice(0, 5) === String(timeSlot).slice(0, 5)
    && ['pending', 'confirmed'].includes(r.status))
}

// --- Lookups ---
export const dishById = (id) => getState().menu.find((m) => Number(m.id) === Number(id))
export const categoryById = (id) => getState().categories.find((c) => Number(c.id) === Number(id))
export function enrichDish(m) {
  const cat = categoryById(m.category_id)
  const options = getState().options.filter((o) => Number(o.menu_item_id) === Number(m.id))
  return { ...m, category_name: cat?.name, category_slug: cat?.slug, options, sizes: options.filter((o) => o.option_type === 'size'), extras: options.filter((o) => o.option_type === 'extra') }
}
export function listMenu({ search, category, is_veg, spicy_level, min_price, max_price, available } = {}) {
  let list = getState().menu.map(enrichDish)
  if (search) { const q = search.toLowerCase(); list = list.filter((m) => (m.name || '').toLowerCase().includes(q) || (m.description || '').toLowerCase().includes(q)) }
  if (category) list = list.filter((m) => m.category_slug === category || String(m.category_id) === String(category))
  if (is_veg !== undefined && is_veg !== '' && is_veg !== null) list = list.filter((m) => !!m.is_veg === (is_veg === true || is_veg === 'true' || is_veg === '1'))
  if (spicy_level !== undefined && spicy_level !== '' && spicy_level !== null) list = list.filter((m) => Number(m.spicy_level) === Number(spicy_level))
  if (min_price) list = list.filter((m) => Number(m.price) >= Number(min_price))
  if (max_price) list = list.filter((m) => Number(m.price) <= Number(max_price))
  if (available !== undefined && available !== '' && available !== null) list = list.filter((m) => !!m.is_available === (available === true || available === 'true'))
  return list
}
export function getDish(id) { const m = dishById(id); if (!m) return null; const s = getState(); const recipe = s.dishIngredients.filter((d) => Number(d.menu_item_id) === Number(id)).map((d) => ({ ...d, ingredient_name: s.ingredients.find((i) => i.id === d.ingredient_id)?.name, unit: s.ingredients.find((i) => i.id === d.ingredient_id)?.unit })); return { ...enrichDish(m), recipe } }

// --- Cart (per-user, localStorage) ---
function cartKey(userId) { return `cart-${userId}` }
export function getCart(userId) {
  const s = getState()
  const raw = s.carts?.[userId] || []
  return raw.map((ci) => {
    const dish = dishById(ci.menu_item_id)
    if (!dish) return null
    const cust = ci.customization || {}
    const opts = s.options.filter((o) => Number(o.menu_item_id) === Number(dish.id))
    const sizeOpt = opts.find((o) => o.option_type === 'size' && o.name === cust.size)
    const extraOpts = opts.filter((o) => o.option_type === 'extra' && Array.isArray(cust.extras) && cust.extras.includes(o.name))
    const unitPrice = lineUnitPrice(dish.price, sizeOpt?.price_modifier, extraOpts)
    return { ...ci, name: dish.name, description: dish.description, price: dish.price, image_url: dish.image_url, is_veg: dish.is_veg, spicy_level: dish.spicy_level, is_available: dish.is_available, category_name: categoryById(dish.category_id)?.name, customization_parsed: cust, unit_price: unitPrice, line_total: Math.round(unitPrice * ci.quantity * 100) / 100 }
  }).filter(Boolean)
}
export function addToCart(userId, { menu_item_id, quantity, customization }) {
  const s = getState()
  s.carts = s.carts || {}
  const cart = s.carts[userId] || []
  const key = JSON.stringify(customization || {})
  const existing = cart.find((c) => Number(c.menu_item_id) === Number(menu_item_id) && JSON.stringify(c.customization || {}) === key)
  if (existing) existing.quantity = Math.min(50, existing.quantity + quantity)
  else cart.push({ id: uid('ci'), menu_item_id, quantity, customization: customization || {} })
  s.carts[userId] = cart
  save(s)
  return getCart(userId)
}
export function updateCartItem(userId, id, { quantity, customization }) {
  const s = getState(); const cart = s.carts?.[userId] || []
  const item = cart.find((c) => c.id === id); if (!item) return getCart(userId)
  if (quantity !== undefined) item.quantity = quantity
  if (customization !== undefined) item.customization = customization
  save(s); return getCart(userId)
}
export function removeCartItem(userId, id) {
  const s = getState(); s.carts[userId] = (s.carts?.[userId] || []).filter((c) => c.id !== id); save(s); return getCart(userId)
}
export function clearCart(userId) { const s = getState(); if (s.carts) s.carts[userId] = []; save(s) }

// --- Orders ---
export function enrichOrder(o) {
  const s = getState()
  const user = s.users.find((u) => u.id === o.user_id)
  const table = s.tables.find((t) => t.id === o.table_id)
  const items = (o.items || []).map((i) => ({ ...i, name: dishById(i.menu_item_id)?.name, image_url: dishById(i.menu_item_id)?.image_url, customization_parsed: i.customization || {} }))
  return { ...o, customer_name: user?.name, customer_email: user?.email, customer_phone: user?.phone, table_number: table?.table_number, items, allowed_next: ORDER_TRANSITIONS[o.status] || [] }
}
export function listOrders(user, { status, order_type, search } = {}) {
  let list = [...getState().orders].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
  if (user?.role === 'customer') list = list.filter((o) => o.user_id === user.id)
  if (status) list = list.filter((o) => o.status === status)
  if (order_type) list = list.filter((o) => o.order_type === order_type)
  if (search) { const q = search.toLowerCase(); list = list.filter((o) => (o.order_number || '').toLowerCase().includes(q) || (o.customer_name || '').toLowerCase().includes(q)) }
  return list.map(enrichOrder)
}
export function getOrder(id) { const o = getState().orders.find((x) => String(x.id) === String(id) || x.order_number === id); return o ? enrichOrder(o) : null }
export function placeOrder(user, { order_type, items, delivery_address, table_id, coupon_code, payment_method }) {
  const s = getState()
  if (order_type === 'delivery' && !delivery_address) throw new Error('delivery_address is required for delivery orders')
  if (order_type === 'dine-in' && !table_id) throw new Error('table_id is required for dine-in orders')
  const lines = []
  for (const it of items) {
    const dish = dishById(it.menu_item_id)
    if (!dish) throw new Error(`Dish #${it.menu_item_id} not found`)
    if (!dish.is_available) throw new Error(`${dish.name} is currently unavailable`)
    const cust = it.customization || {}
    const opts = s.options.filter((o) => Number(o.menu_item_id) === Number(dish.id))
    const sizeOpt = opts.find((o) => o.option_type === 'size' && o.name === cust.size)
    const extraOpts = opts.filter((o) => o.option_type === 'extra' && Array.isArray(cust.extras) && cust.extras.includes(o.name))
    const unitPrice = lineUnitPrice(dish.price, sizeOpt?.price_modifier, extraOpts)
    lines.push({ menu_item_id: dish.id, quantity: it.quantity, customization: cust, unit_price: unitPrice, line_total: Math.round(unitPrice * it.quantity * 100) / 100 })
  }
  let coupon = null
  if (coupon_code) {
    coupon = s.coupons.find((c) => c.code === coupon_code && c.is_active)
    if (!coupon) throw new Error('Invalid or inactive coupon code')
  }
  const totals = computeOrderTotals(lines, order_type, coupon)
  if (coupon && totals.discount === 0) throw new Error(`Coupon requires a minimum order of PKR ${Number(coupon.min_order).toLocaleString('en-PK')}`)
  // Ingredient stock: check + decrement (recipe consumption), reject if insufficient.
  for (const line of lines) {
    const recipe = s.dishIngredients.filter((d) => Number(d.menu_item_id) === Number(line.menu_item_id))
    for (const r of recipe) {
      const ing = s.ingredients.find((i) => i.id === r.ingredient_id)
      const needed = Math.round(r.qty_per_serving * line.quantity * 100) / 100
      if (!ing || Number(ing.stock_qty) < needed) throw new Error(`Insufficient stock of ${ing?.name || 'an ingredient'} for this order`)
    }
  }
  for (const line of lines) {
    const recipe = s.dishIngredients.filter((d) => Number(d.menu_item_id) === Number(line.menu_item_id))
    for (const r of recipe) {
      const ing = s.ingredients.find((i) => i.id === r.ingredient_id)
      const needed = Math.round(r.qty_per_serving * line.quantity * 100) / 100
      ing.stock_qty = Math.round((Number(ing.stock_qty) - needed) * 100) / 100
      s.stockMovements.unshift({ id: uid('sm'), ingredient_id: ing.id, user_id: user.id, type: 'out', quantity: needed, reason: `Order consumption (dish #${line.menu_item_id} x${line.quantity})`, created_at: new Date().toISOString() })
    }
  }
  const orderNumber = `ORD-${String(s.orders.length + 1).padStart(5, '0')}`
  const order = { id: uid('ord'), order_number: orderNumber, user_id: user.id, order_type, table_id: table_id || null, status: 'pending', ...totals, delivery_address: delivery_address || null, payment_method: payment_method || 'cash', payment_status: 'pending', items: lines, created_at: new Date().toISOString() }
  s.orders.unshift(order)
  if (table_id && order_type === 'dine-in') { const t = s.tables.find((x) => x.id === table_id); if (t) t.status = 'occupied' }
  if (s.carts) s.carts[user.id] = []
  save(s)
  return enrichOrder(order)
}
export function advanceOrderStatus(id, status, user) {
  const s = getState()
  const o = s.orders.find((x) => String(x.id) === String(id))
  if (!o) throw new Error('Order not found')
  if (!isValidStatusTransition(o.status, status)) throw new Error(`Invalid status transition: ${o.status} -> ${status}. Allowed next: ${(ORDER_TRANSITIONS[o.status] || []).join(', ') || 'none'}`)
  if (o.order_type === 'delivery' && status === 'completed' && o.status === 'ready') throw new Error('Delivery orders must go Ready -> Delivered -> Completed')
  if ((o.order_type === 'pickup' || o.order_type === 'dine-in') && status === 'delivered') throw new Error(`${o.order_type} orders go Ready -> Completed, not Delivered`)
  o.status = status
  if (status === 'completed' || status === 'cancelled') { const t = s.tables.find((x) => x.id === o.table_id); if (t && t.status === 'occupied') t.status = 'available' }
  if (status === 'delivered' || status === 'completed') o.payment_status = 'paid'
  save(s)
  return enrichOrder(o)
}

// --- Reservations ---
export function listReservations(user, { status, date } = {}) {
  const s = getState()
  let list = [...s.reservations].sort((a, b) => String(b.reservation_date).localeCompare(String(a.reservation_date)))
  if (user?.role === 'customer') list = list.filter((r) => r.user_id === user.id)
  if (status) list = list.filter((r) => r.status === status)
  if (date) list = list.filter((r) => r.reservation_date === date)
  return list.map((r) => ({ ...r, customer_name: s.users.find((u) => u.id === r.user_id)?.name, customer_email: s.users.find((u) => u.id === r.user_id)?.email, customer_phone: s.users.find((u) => u.id === r.user_id)?.phone, table_number: s.tables.find((t) => t.id === r.table_id)?.table_number, capacity: s.tables.find((t) => t.id === r.table_id)?.capacity }))
}
export function createReservation(user, { table_id, reservation_date, time_slot, guests, notes }) {
  const s = getState()
  const table = s.tables.find((t) => t.id === table_id)
  if (!table) throw new Error('Table not found')
  if (guests > table.capacity) throw new Error(`Table ${table.table_number} seats ${table.capacity} guests only`)
  if (isDoubleBooking(s.reservations, table_id, reservation_date, time_slot)) throw new Error(`Table ${table.table_number} is already booked at ${String(time_slot).slice(0, 5)} on ${reservation_date}`)
  const r = { id: uid('res'), user_id: user.id, table_id, reservation_date, time_slot, guests, status: 'pending', notes: notes || '', created_at: new Date().toISOString() }
  s.reservations.unshift(r); save(s)
  return listReservations(user).find((x) => x.id === r.id)
}
export function updateReservationStatus(id, status, user) {
  const s = getState()
  const r = s.reservations.find((x) => x.id === id)
  if (!r) throw new Error('Reservation not found')
  if (user?.role === 'customer') {
    if (r.user_id !== user.id) throw new Error('Forbidden')
    if (status !== 'cancelled') throw new Error('Customers can only cancel their own reservation')
  }
  if (['cancelled', 'completed'].includes(r.status)) throw new Error(`Reservation is already ${r.status}`)
  r.status = status
  const t = s.tables.find((x) => x.id === r.table_id)
  if (t) { if (status === 'confirmed' && t.status === 'available') t.status = 'reserved'; if ((status === 'cancelled' || status === 'completed') && t.status === 'reserved') t.status = 'available' }
  save(s)
  return listReservations(user).find((x) => x.id === id)
}

// --- Generic CRUD over local state (menu, categories, tables, ingredients, staff) ---
function crud(collection) {
  return {
    list: () => [...getState()[collection]],
    create: (d) => { const s = getState(); const item = { id: uid(collection.slice(0, 3)), ...d }; s[collection].push(item); save(s); return item },
    update: (id, d) => { const s = getState(); const i = s[collection].findIndex((x) => String(x.id) === String(id)); if (i >= 0) s[collection][i] = { ...s[collection][i], ...d }; save(s); return s[collection][i] },
    remove: (id) => { const s = getState(); s[collection] = s[collection].filter((x) => String(x.id) !== String(id)); save(s) },
  }
}
export const demoCategories = crud('categories')
export const demoMenu = crud('menu')
export const demoTables = crud('tables')
export const demoIngredients = crud('ingredients')
export const demoStaff = crud('users')

export function adjustStock(id, { type, quantity, reason }, user) {
  const s = getState()
  const ing = s.ingredients.find((i) => String(i.id) === String(id))
  if (!ing) throw new Error('Ingredient not found')
  const current = Number(ing.stock_qty)
  let nextQty
  if (type === 'in') nextQty = current + Number(quantity)
  else if (type === 'out') { nextQty = current - Number(quantity); if (nextQty < 0) throw new Error('Stock cannot go below zero') }
  else nextQty = Number(quantity)
  ing.stock_qty = Math.round(nextQty * 100) / 100
  s.stockMovements.unshift({ id: uid('sm'), ingredient_id: ing.id, user_id: user?.id, type, quantity: Number(quantity), reason: reason || '', created_at: new Date().toISOString() })
  save(s)
  return ing
}

// --- Dashboard / reports (computed from demo orders, never hardcoded) ---
export function computeDashboard() {
  const s = getState()
  const today = new Date().toISOString().slice(0, 10)
  const live = s.orders.filter((o) => o.status !== 'cancelled')
  const todayOrders = s.orders.filter((o) => String(o.created_at).slice(0, 10) === today)
  const todayLive = todayOrders.filter((o) => o.status !== 'cancelled')
  const revenueToday = todayLive.reduce((a, o) => a + Number(o.total || 0), 0)
  const byStatus = {}
  s.orders.forEach((o) => { byStatus[o.status] = (byStatus[o.status] || 0) + 1 })
  const dishMap = {}
  live.forEach((o) => (o.items || []).forEach((i) => { const d = dishById(i.menu_item_id); dishMap[i.menu_item_id] = dishMap[i.menu_item_id] || { id: i.menu_item_id, name: d?.name, price: d?.price, qty_sold: 0, revenue: 0 }; dishMap[i.menu_item_id].qty_sold += i.quantity; dishMap[i.menu_item_id].revenue += Number(i.line_total || 0) }))
  const dayMap = {}
  live.forEach((o) => { const d = String(o.created_at).slice(0, 10); dayMap[d] = dayMap[d] || { date: d, orders: 0, revenue: 0 }; dayMap[d].orders += 1; dayMap[d].revenue += Number(o.total || 0) })
  const typeMap = {}
  s.orders.forEach((o) => { typeMap[o.order_type] = typeMap[o.order_type] || { order_type: o.order_type, count: 0, revenue: 0 }; typeMap[o.order_type].count += 1; if (o.status !== 'cancelled') typeMap[o.order_type].revenue += Number(o.total || 0) })
  return {
    todayRevenue: revenueToday, ordersToday: todayOrders.length,
    avgOrderValue: todayLive.length ? revenueToday / todayLive.length : 0,
    revenueWeek: live.reduce((a, o) => a + Number(o.total || 0), 0), ordersWeek: live.length,
    ordersByStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
    topDishes: Object.values(dishMap).sort((a, b) => b.qty_sold - a.qty_sold).slice(0, 8),
    dailyRevenue: Object.values(dayMap).sort((a, b) => a.date.localeCompare(b.date)),
    ordersByType: Object.values(typeMap),
    lowStock: s.ingredients.filter((i) => Number(i.stock_qty) <= Number(i.reorder_level)),
    pendingOrders: s.orders.filter((o) => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status)).slice(0, 10).map(enrichOrder),
    reservationsToday: s.reservations.filter((r) => r.reservation_date === today && ['pending', 'confirmed'].includes(r.status)).length,
    counts: { dishes: s.menu.length, customers: s.users.filter((u) => u.role === 'customer').length, tables: s.tables.length },
  }
}
export function dailyReport(date) {
  const s = getState()
  const day = s.orders.filter((o) => String(o.created_at).slice(0, 10) === date)
  const live = day.filter((o) => o.status !== 'cancelled')
  const byCategory = {}
  live.forEach((o) => (o.items || []).forEach((i) => { const d = dishById(i.menu_item_id); const cat = categoryById(d?.category_id)?.name || 'Other'; byCategory[cat] = byCategory[cat] || { category: cat, qty: 0, revenue: 0 }; byCategory[cat].qty += i.quantity; byCategory[cat].revenue += Number(i.line_total || 0) }))
  const byPayment = {}
  live.forEach((o) => { byPayment[o.payment_method] = byPayment[o.payment_method] || { payment_method: o.payment_method, orders: 0, revenue: 0 }; byPayment[o.payment_method].orders += 1; byPayment[o.payment_method].revenue += Number(o.total || 0) })
  const byStatus = {}
  day.forEach((o) => { byStatus[o.status] = (byStatus[o.status] || 0) + 1 })
  return {
    date,
    summary: { orders: day.length, revenue: live.reduce((a, o) => a + Number(o.total || 0), 0), subtotal: live.reduce((a, o) => a + Number(o.subtotal || 0), 0), tax: live.reduce((a, o) => a + Number(o.tax || 0), 0), delivery_fees: live.reduce((a, o) => a + Number(o.delivery_fee || 0), 0), discounts: live.reduce((a, o) => a + Number(o.discount || 0), 0), avg_order_value: live.length ? live.reduce((a, o) => a + Number(o.total || 0), 0) / live.length : 0 },
    byCategory: Object.values(byCategory).sort((a, b) => b.revenue - a.revenue),
    byPayment: Object.values(byPayment),
    byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
  }
}
export function exportOrdersCSV(from, to) {
  const s = getState()
  const rows = s.orders.filter((o) => String(o.created_at).slice(0, 10) >= from && String(o.created_at).slice(0, 10) <= to)
  const esc = (v) => { const str = String(v ?? ''); return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str }
  const lines = [['Order Number', 'Date', 'Customer', 'Type', 'Status', 'Subtotal (PKR)', 'Discount (PKR)', 'Delivery Fee (PKR)', 'Tax (PKR)', 'Total (PKR)', 'Payment Method', 'Payment Status'].map(esc).join(',')]
  let totalRevenue = 0
  for (const o of rows) {
    if (o.status !== 'cancelled') totalRevenue += Number(o.total || 0)
    const cust = s.users.find((u) => u.id === o.user_id)?.name || ''
    lines.push([o.order_number, o.created_at, cust, o.order_type, o.status, o.subtotal, o.discount, o.delivery_fee, o.tax, o.total, o.payment_method, o.payment_status].map(esc).join(','))
  }
  lines.push('')
  lines.push(['', '', '', '', '', '', '', '', 'Total revenue (excl. cancelled)', totalRevenue.toFixed(2), '', ''].map(esc).join(','))
  return lines.join('\n')
}
export function downloadCSV(text, filename) {
  const blob = new Blob([text], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url)
}
