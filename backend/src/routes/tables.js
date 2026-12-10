const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireRole } = auth;
const { handleValidationErrors, idParam, tableValidation } = require('../middleware/validate');
const { emitTableChange } = require('../realtime');
const router = express.Router();

// GET /api/tables — public (customers need it to book), staff/admin manage
router.get('/', async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT t.*, (SELECT COUNT(*) FROM reservations r WHERE r.table_id = t.id AND r.status IN (\'pending\',\'confirmed\') AND r.reservation_date = CURDATE()) AS reservations_today FROM restaurant_tables t ORDER BY t.table_number');
    return res.json({ success: true, data: rows });
  } catch (err) { return next(err); }
});
router.get('/:id', idParam(), async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM restaurant_tables WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Table not found' });
    return res.json({ success: true, data: rows[0] });
  } catch (err) { return next(err); }
});
router.post('/', auth, requireRole('admin'), tableValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { table_number, capacity, status } = req.body;
    const pool = getPool();
    const [result] = await pool.query('INSERT INTO restaurant_tables (table_number, capacity, status) VALUES (?, ?, ?)', [table_number, capacity, status || 'available']);
    const [rows] = await pool.query('SELECT * FROM restaurant_tables WHERE id = ?', [result.insertId]);
    emitTableChange(null, 'table:created', rows[0]);
    return res.status(201).json({ success: true, data: rows[0], message: 'Table created' });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'Table number already exists' });
    return next(err);
  }
});
router.put('/:id', auth, requireRole('admin'), idParam(), async (req, res, next) => {
  try {
    const { table_number, capacity, status } = req.body;
    if (status && !['available', 'occupied', 'reserved'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid table status' });
    const pool = getPool();
    const sets = []; const vals = [];
    if (table_number !== undefined) { sets.push('table_number = ?'); vals.push(table_number); }
    if (capacity !== undefined) { sets.push('capacity = ?'); vals.push(capacity); }
    if (status !== undefined) { sets.push('status = ?'); vals.push(status); }
    if (!sets.length) return res.status(400).json({ success: false, message: 'Nothing to update' });
    const [r] = await pool.query(`UPDATE restaurant_tables SET ${sets.join(', ')} WHERE id = ?`, [...vals, req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Table not found' });
    const [rows] = await pool.query('SELECT * FROM restaurant_tables WHERE id = ?', [req.params.id]);
    emitTableChange(null, 'table:updated', rows[0]);
    return res.json({ success: true, data: rows[0], message: 'Table updated' });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'Table number already exists' });
    return next(err);
  }
});
router.delete('/:id', auth, requireRole('admin'), idParam(), async (req, res, next) => {
  try {
    const pool = getPool();
    const [active] = await pool.query('SELECT COUNT(*) AS n FROM reservations WHERE table_id = ? AND status IN (\'pending\',\'confirmed\')', [req.params.id]);
    if (Number(active[0].n) > 0) return res.status(400).json({ success: false, message: 'Cannot delete a table with active reservations' });
    const [r] = await pool.query('DELETE FROM restaurant_tables WHERE id = ?', [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Table not found' });
    emitTableChange(null, 'table:deleted', { id: Number(req.params.id) });
    return res.json({ success: true, message: 'Table deleted' });
  } catch (err) { return next(err); }
});
module.exports = router;
