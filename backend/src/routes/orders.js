const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireRole } = auth;
const { handleValidationErrors, idParam, orderValidation, orderStatusValidation, paginationValidation } = require('../middleware/validate');
const { lineUnitPrice, computeOrderTotals, isValidStatusTransition, allowedNextStatuses, ingredientNeeds, hasSufficientStock, generateOrderNumber } = require('../utils/calculations');
const { emitOrderChange, emitTableChange } = require('../realtime');
const router = express.Router();

const ORDER_LIST_SQL = `SELECT o.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone, t.table_number
  FROM orders o JOIN users u ON u.id = o.user_id LEFT JOIN restaurant_tables t ON t.id = o.table_id`;

async function orderWithItems(pool, orderId) {
  const [rows] = await pool.query(`${ORDER_LIST_SQL} WHERE o.id = ?`, [orderId]);
  if (rows.length === 0) return null;
  const [items] = await pool.query(`SELECT oi.*, m.name, m.image_url FROM order_items oi JOIN menu_items m ON m.id = oi.menu_item_id WHERE oi.order_id = ?`, [orderId]);
  return { ...rows[0], items: items.map((i) => ({ ...i, customization_parsed: (() => { try { return JSON.parse(i.customization || '{}'); } catch (_) { return {}; } })() })), allowed_next: allowedNextStatuses(rows[0].status) };
}

// Resolve unit prices + validate dishes/options; returns { lines, errors }
async function resolveLines(conn, items) {
  const lines = [];
  for (const it of items) {
    const [dishes] = await conn.query('SELECT * FROM menu_items WHERE id = ?', [it.menu_item_id]);
    if (dishes.length === 0) return { error: `Dish #${it.menu_item_id} not found` };
    const dish = dishes[0];
    if (!dish.is_available) return { error: `${dish.name} is currently unavailable` };
    const cust = typeof it.customization === 'string' ? (() => { try { return JSON.parse(it.customization); } catch (_) { return {}; } })() : (it.customization || {});
    const [opts] = await conn.query('SELECT * FROM dish_options WHERE menu_item_id = ?', [dish.id]);
    const sizeOpt = opts.find((o) => o.option_type === 'size' && o.name === cust.size);
    const extraOpts = opts.filter((o) => o.option_type === 'extra' && Array.isArray(cust.extras) && cust.extras.includes(o.name));
    const unitPrice = lineUnitPrice(dish.price, sizeOpt ? sizeOpt.price_modifier : 0, extraOpts);
    lines.push({ menu_item_id: dish.id, quantity: it.quantity, customization: JSON.stringify(cust), unit_price: unitPrice, line_total: Number((unitPrice * it.quantity).toFixed(2)) });
  }
  return { lines };
}

// GET /api/orders — staff/admin see all (filter by status/type), customers see own
router.get('/', auth, paginationValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const offset = (page - 1) * limit;
    const where = []; const vals = [];
    if (req.user.role === 'customer') { where.push('o.user_id = ?'); vals.push(req.user.id); }
    if (req.query.status) { where.push('o.status = ?'); vals.push(req.query.status); }
    if (req.query.order_type) { where.push('o.order_type = ?'); vals.push(req.query.order_type); }
    if (req.query.search) { where.push('(o.order_number LIKE ? OR u.name LIKE ?)'); vals.push(`%${req.query.search}%`, `%${req.query.search}%`); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const pool = getPool();
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM orders o JOIN users u ON u.id = o.user_id ${whereSql}`, vals);
    const [rows] = await pool.query(`${ORDER_LIST_SQL} ${whereSql} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`, [...vals, limit, offset]);
    const orders = [];
    for (const r of rows) { const full = await orderWithItems(pool, r.id); orders.push(full); }
    return res.json({ success: true, data: orders, pagination: { total: Number(countRows[0].total), page, limit, totalPages: Math.max(1, Math.ceil(Number(countRows[0].total) / limit)) } });
  } catch (err) { return next(err); }
});

// GET /api/orders/coupons/validate?code=WELCOME10 — validate a coupon
router.get('/coupons/validate', auth, async (req, res, next) => {
  try {
    const { code } = req.query;
    if (!code) return res.status(400).json({ success: false, message: 'code is required' });
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM coupons WHERE code = ? AND is_active = 1', [code]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Invalid or inactive coupon code' });
    return res.json({ success: true, data: rows[0] });
  } catch (err) { return next(err); }
});


// GET /api/orders/:id — owner or staff/admin
router.get('/:id', auth, async (req, res, next) => {
  try {
    const pool = getPool();
    const identifier = req.params.id;

    let orderId;

    if (/^[1-9][0-9]*$/.test(identifier)) {
      orderId = identifier;
    } else if (/^ORD-[0-9]+$/.test(identifier)) {
      const [matches] = await pool.query(
        'SELECT id FROM orders WHERE order_number = ?',
        [identifier]
      );

      if (matches.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      orderId = matches[0].id;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid order identifier'
      });
    }

    const order = await orderWithItems(pool, orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (req.user.role === 'customer' && order.user_id !== req.user.id) return res.status(403).json({ success: false, message: 'Forbidden' });
    return res.json({ success: true, data: order });
  } catch (err) { return next(err); }
});

// POST /api/orders — place an order (transaction: coupon, stock check + decrement, order + items, clear cart)
router.post('/', auth, orderValidation, handleValidationErrors, async (req, res, next) => {
  const { order_type, items, delivery_address, table_id, coupon_code, payment_method } = req.body;
  let conn;
  try {
    const pool = getPool();
    conn = await pool.getConnection();
    await conn.beginTransaction();
    if (order_type === 'delivery' && !delivery_address) { await conn.rollback(); return res.status(400).json({ success: false, message: 'delivery_address is required for delivery orders' }); }
    if (order_type === 'dine-in' && !table_id) { await conn.rollback(); return res.status(400).json({ success: false, message: 'table_id is required for dine-in orders' }); }
    if (table_id) {
      const [tables] = await conn.query('SELECT * FROM restaurant_tables WHERE id = ? FOR UPDATE', [table_id]);
      if (tables.length === 0) { await conn.rollback(); return res.status(404).json({ success: false, message: 'Table not found' }); }
      if (tables[0].status === 'occupied') { await conn.rollback(); return res.status(400).json({ success: false, message: 'Table is currently occupied' }); }
    }
    const { lines, error } = await resolveLines(conn, items);
    if (error) { await conn.rollback(); return res.status(400).json({ success: false, message: error }); }
    let coupon = null;
    if (coupon_code) {
      const [coupons] = await conn.query('SELECT * FROM coupons WHERE code = ? AND is_active = 1', [coupon_code]);
      if (coupons.length === 0) { await conn.rollback(); return res.status(400).json({ success: false, message: 'Invalid or inactive coupon code' }); }
      coupon = coupons[0];
    }
    const totals = computeOrderTotals(lines, order_type, coupon);
    if (coupon && totals.discount === 0) { await conn.rollback(); return res.status(400).json({ success: false, message: `Coupon requires a minimum order of PKR ${Number(coupon.min_order).toLocaleString('en-PK')}` }); }
    // Ingredient stock: check + decrement per recipe, inside the transaction.
    for (const line of lines) {
      const [recipe] = await conn.query('SELECT di.*, i.stock_qty FROM dish_ingredients di JOIN ingredients i ON i.id = di.ingredient_id WHERE di.menu_item_id = ?', [line.menu_item_id]);
      const needs = ingredientNeeds(recipe, line.quantity);
      if (!hasSufficientStock(needs)) {
        const short = needs.find((n) => Number(n.stock_qty) < Number(n.needed));
        const [ing] = await conn.query('SELECT name FROM ingredients WHERE id = ?', [short.ingredient_id]);
        await conn.rollback();
        return res.status(400).json({ success: false, message: `Insufficient stock of ${ing.length ? ing[0].name : 'an ingredient'} for this order` });
      }
      for (const n of needs) {
        await conn.query('UPDATE ingredients SET stock_qty = stock_qty - ? WHERE id = ?', [n.needed, n.ingredient_id]);
        await conn.query('INSERT INTO stock_movements (ingredient_id, user_id, type, quantity, reason) VALUES (?, ?, ?, ?, ?)', [n.ingredient_id, req.user.id, 'out', n.needed, `Order consumption (dish #${line.menu_item_id} x${line.quantity})`]);
      }
    }
    const [countRows] = await conn.query('SELECT COUNT(*) AS n FROM orders');
    const orderNumber = generateOrderNumber(Number(countRows[0].n) + 1);
    const [result] = await conn.query(
      'INSERT INTO orders (order_number, user_id, order_type, table_id, status, subtotal, delivery_fee, tax, discount, total, delivery_address, payment_method, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [orderNumber, req.user.id, order_type, table_id || null, 'pending', totals.subtotal, totals.delivery_fee, totals.tax, totals.discount, totals.total, delivery_address || null, payment_method || 'cash', 'pending']);
    const orderId = result.insertId;
    for (const line of lines) {
      await conn.query('INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, customization, line_total) VALUES (?, ?, ?, ?, ?, ?)', [orderId, line.menu_item_id, line.quantity, line.unit_price, line.customization, line.line_total]);
    }
    if (table_id && order_type === 'dine-in') await conn.query("UPDATE restaurant_tables SET status = 'occupied' WHERE id = ?", [table_id]);
    await conn.query('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    await conn.commit();
    const order = await orderWithItems(pool, orderId);
    // Real-time: emit only after the transaction committed.
    emitOrderChange(null, 'order:created', order);
    if (table_id && order_type === 'dine-in') {
      const [tRows] = await pool.query('SELECT * FROM restaurant_tables WHERE id = ?', [table_id]);
      if (tRows.length) emitTableChange(null, 'table:updated', tRows[0]);
    }
    return res.status(201).json({ success: true, data: order, message: `Order ${orderNumber} placed. Payment is simulated (demo only) — no money was charged.` });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});

// PATCH /api/orders/:id/status — staff/admin, valid transitions only
router.patch('/:id/status', auth, requireRole('staff', 'admin'), idParam(), orderStatusValidation, handleValidationErrors, async (req, res, next) => {
  let conn;
  try {
    const { status } = req.body;
    const pool = getPool();
    conn = await pool.getConnection();
    const [rows] = await conn.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Order not found' });
    const order = rows[0];
    if (!isValidStatusTransition(order.status, status)) {
      return res.status(400).json({ success: false, message: `Invalid status transition: ${order.status} -> ${status}. Allowed next: ${allowedNextStatuses(order.status).join(', ') || 'none'}` });
    }
    if (order.order_type === 'delivery' && status === 'completed' && order.status === 'ready') {
      return res.status(400).json({ success: false, message: 'Delivery orders must go Ready -> Delivered -> Completed' });
    }
    if ((order.order_type === 'pickup' || order.order_type === 'dine-in') && status === 'delivered') {
      return res.status(400).json({ success: false, message: `${order.order_type} orders go Ready -> Completed, not Delivered` });
    }
    await conn.beginTransaction();
    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    if (status === 'completed' || status === 'cancelled') {
      if (order.table_id) await conn.query("UPDATE restaurant_tables SET status = 'available' WHERE id = ? AND status = 'occupied'", [order.table_id]);
    }
    if (status === 'delivered' || status === 'completed') {
      await conn.query("UPDATE orders SET payment_status = 'paid' WHERE id = ? AND payment_status = 'pending'", [req.params.id]);
    }
    await conn.commit();
    const updated = await orderWithItems(pool, req.params.id);
    // Real-time: emit only after the transaction committed.
    emitOrderChange(null, 'order:updated', updated);
    if ((status === 'completed' || status === 'cancelled') && order.table_id) {
      const [tRows] = await pool.query('SELECT * FROM restaurant_tables WHERE id = ?', [order.table_id]);
      if (tRows.length) emitTableChange(null, 'table:updated', tRows[0]);
    }
    return res.json({ success: true, data: updated, message: `Order status updated to ${status}` });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});

// POST /api/orders/:id/cancel — customer cancels own pending/confirmed order
router.post('/:id/cancel', auth, idParam(), async (req, res, next) => {
  let conn;
  try {
    const pool = getPool();
    conn = await pool.getConnection();
    const [rows] = await conn.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Order not found' });
    const order = rows[0];
    if (req.user.role === 'customer' && order.user_id !== req.user.id) return res.status(403).json({ success: false, message: 'Forbidden' });
    if (!isValidStatusTransition(order.status, 'cancelled')) return res.status(400).json({ success: false, message: `Cannot cancel an order in status ${order.status}` });
    await conn.beginTransaction();
    await conn.query("UPDATE orders SET status = 'cancelled' WHERE id = ?", [req.params.id]);
    if (order.table_id) await conn.query("UPDATE restaurant_tables SET status = 'available' WHERE id = ? AND status = 'occupied'", [order.table_id]);
    await conn.commit();
    const updated = await orderWithItems(pool, req.params.id);
    // Real-time: emit only after the transaction committed.
    emitOrderChange(null, 'order:updated', updated);
    if (order.table_id) {
      const [tRows] = await pool.query('SELECT * FROM restaurant_tables WHERE id = ?', [order.table_id]);
      if (tRows.length) emitTableChange(null, 'table:updated', tRows[0]);
    }
    return res.json({ success: true, data: updated, message: 'Order cancelled' });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});

module.exports = router;
