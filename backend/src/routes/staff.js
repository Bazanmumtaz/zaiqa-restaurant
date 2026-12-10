const express = require('express');
const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireRole } = auth;
const { handleValidationErrors, idParam, staffValidation } = require('../middleware/validate');
const router = express.Router();

// All staff routes are admin-only. Customers list = customer management (list + order history).
function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email, role: row.role, phone: row.phone || null, address: row.address || null, is_active: !!row.is_active, created_at: row.created_at };
}

// GET /api/staff — staff + admin users
router.get('/', auth, requireRole('admin'), async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query("SELECT * FROM users WHERE role IN ('staff','admin') ORDER BY role, name");
    return res.json({ success: true, data: rows.map(publicUser) });
  } catch (err) { return next(err); }
});

// GET /api/staff/customers — customer list with order counts + lifetime spend
router.get('/customers', auth, requireRole('staff', 'admin'), async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(`SELECT u.*, COUNT(o.id) AS order_count, COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total ELSE 0 END), 0) AS lifetime_spend,
      MAX(o.created_at) AS last_order_at FROM users u LEFT JOIN orders o ON o.user_id = u.id WHERE u.role = 'customer' GROUP BY u.id ORDER BY lifetime_spend DESC`);
    return res.json({ success: true, data: rows.map((r) => ({ ...publicUser(r), order_count: Number(r.order_count), lifetime_spend: Number(r.lifetime_spend), last_order_at: r.last_order_at })) });
  } catch (err) { return next(err); }
});

// GET /api/staff/customers/:id — one customer + order history
router.get('/customers/:id', auth, requireRole('staff', 'admin'), idParam(), async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query("SELECT * FROM users WHERE id = ? AND role = 'customer'", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Customer not found' });
    const [orders] = await pool.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', [req.params.id]);
    const [reservations] = await pool.query('SELECT * FROM reservations WHERE user_id = ? ORDER BY reservation_date DESC LIMIT 20', [req.params.id]);
    return res.json({ success: true, data: { user: publicUser(rows[0]), orders, reservations } });
  } catch (err) { return next(err); }
});

// POST /api/staff — admin creates a staff (or admin) user
router.post('/', auth, requireRole('admin'), staffValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { name, email, password, role, phone } = req.body;
    const pool = getPool();
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) return res.status(400).json({ success: false, message: 'Email is already registered' });
    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query('INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)', [name, email, passwordHash, role, phone || null]);
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: publicUser(rows[0]), message: 'Staff account created' });
  } catch (err) { return next(err); }
});

// PATCH /api/staff/:id/active — toggle a staff/admin account active flag
router.patch('/:id/active', auth, requireRole('admin'), idParam(), async (req, res, next) => {
  try {
    const { is_active } = req.body;
    if (typeof is_active !== 'boolean') return res.status(400).json({ success: false, message: 'is_active must be boolean' });
    if (Number(req.params.id) === req.user.id) return res.status(400).json({ success: false, message: 'You cannot deactivate your own account' });
    const pool = getPool();
    const [r] = await pool.query("UPDATE users SET is_active = ? WHERE id = ? AND role IN ('staff','admin')", [is_active ? 1 : 0, req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Staff member not found' });
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: publicUser(rows[0]), message: is_active ? 'Account activated' : 'Account deactivated' });
  } catch (err) { return next(err); }
});

// DELETE /api/staff/:id — admin removes a staff account (orders/reservations keep history via RESTRICT? users FK is RESTRICT, so blocked if linked)
router.delete('/:id', auth, requireRole('admin'), idParam(), async (req, res, next) => {
  try {
    if (Number(req.params.id) === req.user.id) return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    const pool = getPool();
    const [r] = await pool.query("DELETE FROM users WHERE id = ? AND role IN ('staff','admin')", [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Staff member not found' });
    return res.json({ success: true, message: 'Staff account deleted' });
  } catch (err) {
    if (err && err.code === 'ER_ROW_IS_REFERENCED_2') return res.status(400).json({ success: false, message: 'Cannot delete: this user has orders, reservations or stock movements. Deactivate the account instead.' });
    return next(err);
  }
});
module.exports = router;
