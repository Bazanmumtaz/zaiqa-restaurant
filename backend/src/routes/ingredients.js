const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireRole } = auth;
const { handleValidationErrors, idParam, ingredientValidation, stockMovementValidation } = require('../middleware/validate');
const { lowStockIngredients } = require('../utils/calculations');
const router = express.Router();

// GET /api/ingredients — staff/admin; ?low_stock=true filters
router.get('/', auth, requireRole('staff', 'admin'), async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM ingredients ORDER BY name');
    const list = req.query.low_stock === 'true' ? lowStockIngredients(rows) : rows;
    return res.json({ success: true, data: list });
  } catch (err) { return next(err); }
});
// GET /api/ingredients/movements/all — recent stock movements (must be before /:id? No — different path, fine)
router.get('/movements/all', auth, requireRole('staff', 'admin'), async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT sm.*, i.name AS ingredient_name, i.unit, u.name AS user_name FROM stock_movements sm JOIN ingredients i ON i.id = sm.ingredient_id LEFT JOIN users u ON u.id = sm.user_id ORDER BY sm.created_at DESC LIMIT 100');
    return res.json({ success: true, data: rows });
  } catch (err) { return next(err); }
});

router.get('/:id', auth, requireRole('staff', 'admin'), idParam(), async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM ingredients WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Ingredient not found' });
    const [movements] = await pool.query('SELECT sm.*, u.name AS user_name FROM stock_movements sm LEFT JOIN users u ON u.id = sm.user_id WHERE sm.ingredient_id = ? ORDER BY sm.created_at DESC LIMIT 20', [req.params.id]);
    return res.json({ success: true, data: { ...rows[0], movements } });
  } catch (err) { return next(err); }
});
router.post('/', auth, requireRole('staff', 'admin'), ingredientValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { name, unit, stock_qty, reorder_level, cost_per_unit } = req.body;
    const pool = getPool();
    const [result] = await pool.query('INSERT INTO ingredients (name, unit, stock_qty, reorder_level, cost_per_unit) VALUES (?, ?, ?, ?, ?)', [name, unit, stock_qty ?? 0, reorder_level ?? 0, cost_per_unit ?? 0]);
    const [rows] = await pool.query('SELECT * FROM ingredients WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0], message: 'Ingredient created' });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'Ingredient already exists' });
    return next(err);
  }
});
router.put('/:id', auth, requireRole('staff', 'admin'), idParam(), async (req, res, next) => {
  try {
    const { name, unit, stock_qty, reorder_level, cost_per_unit } = req.body;
    const pool = getPool();
    const sets = []; const vals = [];
    const set = (col, v) => { if (v !== undefined) { sets.push(`${col} = ?`); vals.push(v); } };
    set('name', name); set('unit', unit); set('stock_qty', stock_qty); set('reorder_level', reorder_level); set('cost_per_unit', cost_per_unit);
    if (!sets.length) return res.status(400).json({ success: false, message: 'Nothing to update' });
    const [r] = await pool.query(`UPDATE ingredients SET ${sets.join(', ')} WHERE id = ?`, [...vals, req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Ingredient not found' });
    const [rows] = await pool.query('SELECT * FROM ingredients WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: rows[0], message: 'Ingredient updated' });
  } catch (err) { return next(err); }
});
router.delete('/:id', auth, requireRole('admin'), idParam(), async (req, res, next) => {
  try {
    const pool = getPool();
    const [used] = await pool.query('SELECT COUNT(*) AS n FROM dish_ingredients WHERE ingredient_id = ?', [req.params.id]);
    if (Number(used[0].n) > 0) return res.status(400).json({ success: false, message: 'Ingredient is used in dish recipes. Remove it from recipes first.' });
    const [r] = await pool.query('DELETE FROM ingredients WHERE id = ?', [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Ingredient not found' });
    return res.json({ success: true, message: 'Ingredient deleted' });
  } catch (err) { return next(err); }
});
// POST /api/ingredients/:id/stock — stock in / out / adjustment (logged in stock_movements)
router.post('/:id/stock', auth, requireRole('staff', 'admin'), idParam(), stockMovementValidation, handleValidationErrors, async (req, res, next) => {
  let conn;
  try {
    const { type, quantity, reason } = req.body;
    const pool = getPool();
    conn = await pool.getConnection();
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM ingredients WHERE id = ? FOR UPDATE', [req.params.id]);
    if (rows.length === 0) { await conn.rollback(); return res.status(404).json({ success: false, message: 'Ingredient not found' }); }
    const current = Number(rows[0].stock_qty);
    let nextQty;
    if (type === 'in') nextQty = current + Number(quantity);
    else if (type === 'out') { nextQty = current - Number(quantity); if (nextQty < 0) { await conn.rollback(); return res.status(400).json({ success: false, message: 'Stock cannot go below zero' }); } }
    else nextQty = Number(quantity); // adjustment sets absolute stock
    await conn.query('UPDATE ingredients SET stock_qty = ? WHERE id = ?', [nextQty, req.params.id]);
    await conn.query('INSERT INTO stock_movements (ingredient_id, user_id, type, quantity, reason) VALUES (?, ?, ?, ?, ?)', [req.params.id, req.user.id, type, quantity, reason || null]);
    await conn.commit();
    const [updated] = await pool.query('SELECT * FROM ingredients WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: updated[0], message: `Stock ${type === 'in' ? 'added' : type === 'out' ? 'removed' : 'adjusted'}` });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});
module.exports = router;
