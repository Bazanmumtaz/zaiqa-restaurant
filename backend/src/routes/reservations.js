const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireRole } = auth;
const { handleValidationErrors, idParam, reservationValidation } = require('../middleware/validate');
const { isDoubleBooking } = require('../utils/calculations');
const { emitReservationChange, emitTableChange } = require('../realtime');
const router = express.Router();

const LIST_SQL = `SELECT r.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone, t.table_number, t.capacity
  FROM reservations r JOIN users u ON u.id = r.user_id JOIN restaurant_tables t ON t.id = r.table_id`;

// GET /api/reservations — staff/admin all, customers own
router.get('/', auth, async (req, res, next) => {
  try {
    const where = []; const vals = [];
    if (req.user.role === 'customer') { where.push('r.user_id = ?'); vals.push(req.user.id); }
    if (req.query.status) { where.push('r.status = ?'); vals.push(req.query.status); }
    if (req.query.date) { where.push('r.reservation_date = ?'); vals.push(req.query.date); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const pool = getPool();
    const [rows] = await pool.query(`${LIST_SQL} ${whereSql} ORDER BY r.reservation_date DESC, r.time_slot`, vals);
    return res.json({ success: true, data: rows });
  } catch (err) { return next(err); }
});

// GET /api/reservations/:id
router.get('/:id', auth, idParam(), async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(`${LIST_SQL} WHERE r.id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Reservation not found' });
    if (req.user.role === 'customer' && rows[0].user_id !== req.user.id) return res.status(403).json({ success: false, message: 'Forbidden' });
    return res.json({ success: true, data: rows[0] });
  } catch (err) { return next(err); }
});

// POST /api/reservations — any logged-in user books a table; double-booking prevented
router.post('/', auth, reservationValidation, handleValidationErrors, async (req, res, next) => {
  let conn;
  try {
    const { table_id, reservation_date, time_slot, guests, notes } = req.body;
    const pool = getPool();
    conn = await pool.getConnection();
    await conn.beginTransaction();
    const [tables] = await conn.query('SELECT * FROM restaurant_tables WHERE id = ? FOR UPDATE', [table_id]);
    if (tables.length === 0) { await conn.rollback(); return res.status(404).json({ success: false, message: 'Table not found' }); }
    if (guests > tables[0].capacity) { await conn.rollback(); return res.status(400).json({ success: false, message: `Table ${tables[0].table_number} seats ${tables[0].capacity} guests only` }); }
    const [existing] = await conn.query("SELECT * FROM reservations WHERE table_id = ? AND reservation_date = ? AND status IN ('pending','confirmed')", [table_id, reservation_date]);
    if (isDoubleBooking(existing, table_id, reservation_date, time_slot)) {
      await conn.rollback();
      return res.status(400).json({ success: false, message: `Table ${tables[0].table_number} is already booked at ${String(time_slot).slice(0, 5)} on ${reservation_date}` });
    }
    const [result] = await conn.query('INSERT INTO reservations (user_id, table_id, reservation_date, time_slot, guests, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, table_id, reservation_date, time_slot, guests, 'pending', notes || null]);
    await conn.commit();
    const [rows] = await pool.query(`${LIST_SQL} WHERE r.id = ?`, [result.insertId]);
    // Real-time: emit only after the transaction committed.
    emitReservationChange(null, 'reservation:created', rows[0]);
    return res.status(201).json({ success: true, data: rows[0], message: 'Reservation requested — awaiting confirmation' });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});

// PATCH /api/reservations/:id/status — staff/admin confirm/complete/cancel; customer cancels own
router.patch('/:id/status', auth, idParam(), async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['pending', 'confirmed', 'cancelled', 'completed'];
    if (!allowed.includes(status)) return res.status(400).json({ success: false, message: 'Invalid reservation status' });
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM reservations WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Reservation not found' });
    const r = rows[0];
    if (req.user.role === 'customer') {
      if (r.user_id !== req.user.id) return res.status(403).json({ success: false, message: 'Forbidden' });
      if (status !== 'cancelled') return res.status(403).json({ success: false, message: 'Customers can only cancel their own reservation' });
      if (['cancelled', 'completed'].includes(r.status)) return res.status(400).json({ success: false, message: `Reservation is already ${r.status}` });
    }
    if (['cancelled', 'completed'].includes(r.status) && status !== r.status) return res.status(400).json({ success: false, message: `Reservation is already ${r.status} and cannot change` });
    await pool.query('UPDATE reservations SET status = ? WHERE id = ?', [status, req.params.id]);
    if (status === 'confirmed') await pool.query("UPDATE restaurant_tables SET status = 'reserved' WHERE id = ? AND status = 'available'", [r.table_id]);
    if (status === 'cancelled' || status === 'completed') await pool.query("UPDATE restaurant_tables SET status = 'available' WHERE id = ? AND status = 'reserved'", [r.table_id]);
    const [updated] = await pool.query(`${LIST_SQL} WHERE r.id = ?`, [req.params.id]);
    // Real-time: emit only after the update committed.
    emitReservationChange(null, 'reservation:updated', updated[0]);
    if (['confirmed', 'cancelled', 'completed'].includes(status)) {
      const [tRows] = await pool.query('SELECT * FROM restaurant_tables WHERE id = ?', [r.table_id]);
      if (tRows.length) emitTableChange(null, 'table:updated', tRows[0]);
    }
    return res.json({ success: true, data: updated[0], message: `Reservation ${status}` });
  } catch (err) { return next(err); }
});

module.exports = router;
