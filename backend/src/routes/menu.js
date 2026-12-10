const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireRole } = auth;
const { handleValidationErrors, idParam, menuItemValidation, menuItemUpdateValidation, paginationValidation } = require('../middleware/validate');
const router = express.Router();

const LIST_SQL = `SELECT m.*, c.name AS category_name, c.slug AS category_slug FROM menu_items m LEFT JOIN categories c ON c.id = m.category_id`;
const OPTIONS_SQL = `SELECT * FROM dish_options WHERE menu_item_id = ? ORDER BY option_type, price_modifier`;
const RECIPE_SQL = `SELECT di.*, i.name AS ingredient_name, i.unit, i.stock_qty FROM dish_ingredients di JOIN ingredients i ON i.id = di.ingredient_id WHERE di.menu_item_id = ?`;

async function withOptions(pool, rows) {
  const out = [];
  for (const r of rows) {
    const [opts] = await pool.query(OPTIONS_SQL, [r.id]);
    out.push({ ...r, options: opts, sizes: opts.filter((o) => o.option_type === 'size'), extras: opts.filter((o) => o.option_type === 'extra') });
  }
  return out;
}

// GET /api/menu — public, search + filters + pagination
router.get('/', paginationValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { search, category, category_id, is_veg, spicy_level, min_price, max_price, available } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const offset = (page - 1) * limit;
    const where = [];
    const vals = [];
    if (search) { where.push('(m.name LIKE ? OR m.description LIKE ?)'); vals.push(`%${search}%`, `%${search}%`); }
    if (category_id) { where.push('m.category_id = ?'); vals.push(category_id); }
    else if (category) { where.push('c.slug = ?'); vals.push(category); }
    if (is_veg !== undefined && is_veg !== '') { where.push('m.is_veg = ?'); vals.push(is_veg === 'true' || is_veg === '1' ? 1 : 0); }
    if (spicy_level !== undefined && spicy_level !== '') { where.push('m.spicy_level = ?'); vals.push(spicy_level); }
    if (min_price !== undefined && min_price !== '') { where.push('m.price >= ?'); vals.push(min_price); }
    if (max_price !== undefined && max_price !== '') { where.push('m.price <= ?'); vals.push(max_price); }
    if (available !== undefined && available !== '') { where.push('m.is_available = ?'); vals.push(available === 'true' || available === '1' ? 1 : 0); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const pool = getPool();
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM menu_items m LEFT JOIN categories c ON c.id = m.category_id ${whereSql}`, vals);
    const [rows] = await pool.query(`${LIST_SQL} ${whereSql} ORDER BY c.name, m.name LIMIT ? OFFSET ?`, [...vals, limit, offset]);
    const items = await withOptions(pool, rows);
    return res.json({ success: true, data: items, pagination: { total: Number(countRows[0].total), page, limit, totalPages: Math.max(1, Math.ceil(Number(countRows[0].total) / limit)) } });
  } catch (err) { return next(err); }
});

// GET /api/menu/:id — public detail with options + recipe
router.get('/:id', idParam(), handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(`${LIST_SQL} WHERE m.id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Dish not found' });
    const [opts] = await pool.query(OPTIONS_SQL, [req.params.id]);
    const [recipe] = await pool.query(RECIPE_SQL, [req.params.id]);
    return res.json({ success: true, data: { ...rows[0], options: opts, sizes: opts.filter((o) => o.option_type === 'size'), extras: opts.filter((o) => o.option_type === 'extra'), recipe } });
  } catch (err) { return next(err); }
});

// POST /api/menu — staff/admin
router.post('/', auth, requireRole('staff', 'admin'), menuItemValidation, handleValidationErrors, async (req, res, next) => {
  let conn;
  try {
    const { name, description, category_id, price, image_url, is_veg, spicy_level, prep_time_minutes, is_available, options, recipe } = req.body;
    const pool = getPool();
    conn = await pool.getConnection();
    await conn.beginTransaction();
    const [result] = await conn.query('INSERT INTO menu_items (name, description, category_id, price, image_url, is_veg, spicy_level, prep_time_minutes, is_available) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [name, description || null, category_id, price, image_url || null, is_veg ? 1 : 0, spicy_level ?? 0, prep_time_minutes || 20, is_available === false ? 0 : 1]);
    const dishId = result.insertId;
    for (const o of Array.isArray(options) ? options : []) {
      if (!o.name || !['size', 'extra'].includes(o.option_type)) continue;
      await conn.query('INSERT INTO dish_options (menu_item_id, option_type, name, price_modifier) VALUES (?, ?, ?, ?)', [dishId, o.option_type, o.name, o.price_modifier || 0]);
    }
    for (const r of Array.isArray(recipe) ? recipe : []) {
      if (!r.ingredient_id || r.qty_per_serving == null) continue;
      await conn.query('INSERT INTO dish_ingredients (menu_item_id, ingredient_id, qty_per_serving) VALUES (?, ?, ?)', [dishId, r.ingredient_id, r.qty_per_serving]);
    }
    await conn.commit();
    const [rows] = await pool.query(`${LIST_SQL} WHERE m.id = ?`, [dishId]);
    const [opts] = await pool.query(OPTIONS_SQL, [dishId]);
    return res.status(201).json({ success: true, data: { ...rows[0], options: opts }, message: 'Dish created' });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});

// PUT /api/menu/:id — staff/admin
router.put('/:id', auth, requireRole('staff', 'admin'), idParam(), menuItemUpdateValidation, handleValidationErrors, async (req, res, next) => {
  let conn;
  try {
    const { name, description, category_id, price, image_url, is_veg, spicy_level, prep_time_minutes, is_available, options, recipe } = req.body;
    const pool = getPool();
    conn = await pool.getConnection();
    await conn.beginTransaction();
    const sets = []; const vals = [];
    const set = (col, v) => { if (v !== undefined) { sets.push(`${col} = ?`); vals.push(v); } };
    set('name', name); set('description', description); set('category_id', category_id); set('price', price); set('image_url', image_url);
    if (is_veg !== undefined) set('is_veg', is_veg ? 1 : 0);
    set('spicy_level', spicy_level); set('prep_time_minutes', prep_time_minutes);
    if (is_available !== undefined) set('is_available', is_available ? 1 : 0);
    if (sets.length > 0) {
      const [r] = await conn.query(`UPDATE menu_items SET ${sets.join(', ')} WHERE id = ?`, [...vals, req.params.id]);
      if (r.affectedRows === 0) { await conn.rollback(); return res.status(404).json({ success: false, message: 'Dish not found' }); }
    }
    if (Array.isArray(options)) {
      await conn.query('DELETE FROM dish_options WHERE menu_item_id = ?', [req.params.id]);
      for (const o of options) {
        if (!o.name || !['size', 'extra'].includes(o.option_type)) continue;
        await conn.query('INSERT INTO dish_options (menu_item_id, option_type, name, price_modifier) VALUES (?, ?, ?, ?)', [req.params.id, o.option_type, o.name, o.price_modifier || 0]);
      }
    }
    if (Array.isArray(recipe)) {
      await conn.query('DELETE FROM dish_ingredients WHERE menu_item_id = ?', [req.params.id]);
      for (const r of recipe) {
        if (!r.ingredient_id || r.qty_per_serving == null) continue;
        await conn.query('INSERT INTO dish_ingredients (menu_item_id, ingredient_id, qty_per_serving) VALUES (?, ?, ?)', [req.params.id, r.ingredient_id, r.qty_per_serving]);
      }
    }
    await conn.commit();
    const [rows] = await pool.query(`${LIST_SQL} WHERE m.id = ?`, [req.params.id]);
    const [opts] = await pool.query(OPTIONS_SQL, [req.params.id]);
    return res.json({ success: true, data: { ...rows[0], options: opts }, message: 'Dish updated' });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});

// DELETE /api/menu/:id — staff/admin
router.delete('/:id', auth, requireRole('staff', 'admin'), idParam(), async (req, res, next) => {
  try {
    const pool = getPool();
    const [r] = await pool.query('DELETE FROM menu_items WHERE id = ?', [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Dish not found' });
    return res.json({ success: true, message: 'Dish deleted' });
  } catch (err) { return next(err); }
});

// PATCH /api/menu/:id/availability — staff/admin quick toggle
router.patch('/:id/availability', auth, requireRole('staff', 'admin'), idParam(), async (req, res, next) => {
  try {
    const { is_available } = req.body;
    if (typeof is_available !== 'boolean') return res.status(400).json({ success: false, message: 'is_available must be boolean' });
    const pool = getPool();
    const [r] = await pool.query('UPDATE menu_items SET is_available = ? WHERE id = ?', [is_available ? 1 : 0, req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Dish not found' });
    return res.json({ success: true, message: is_available ? 'Dish marked available' : 'Dish marked unavailable' });
  } catch (err) { return next(err); }
});

module.exports = router;
