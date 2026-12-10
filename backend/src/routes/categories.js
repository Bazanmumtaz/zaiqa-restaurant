const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireRole } = auth;
const { handleValidationErrors, idParam, categoryValidation, categoryUpdateValidation } = require('../middleware/validate');
const router = express.Router();

function slugify(s) { return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }

// GET /api/categories — public list
router.get('/', async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT c.*, (SELECT COUNT(*) FROM menu_items m WHERE m.category_id = c.id) AS dish_count FROM categories c ORDER BY c.name');
    return res.json({ success: true, data: rows });
  } catch (err) { return next(err); }
});

// POST /api/categories — admin only
router.post('/', auth, requireRole('admin'), categoryValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const slug = req.body.slug ? slugify(req.body.slug) : slugify(name);
    const pool = getPool();
    const [result] = await pool.query('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)', [name, slug, description || null]);
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0], message: 'Category created' });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'Category name or slug already exists' });
    return next(err);
  }
});

// PUT /api/categories/:id — admin only
router.put('/:id', auth, requireRole('admin'), idParam(), categoryUpdateValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const slug = req.body.slug ? slugify(req.body.slug) : (name ? slugify(name) : undefined);
    const pool = getPool();
    const sets = [];
    const vals = [];
    if (name !== undefined) { sets.push('name = ?'); vals.push(name); }
    if (slug !== undefined) { sets.push('slug = ?'); vals.push(slug); }
    if (description !== undefined) { sets.push('description = ?'); vals.push(description); }
    if (sets.length === 0) return res.status(400).json({ success: false, message: 'Nothing to update' });
    const [r] = await pool.query(`UPDATE categories SET ${sets.join(', ')} WHERE id = ?`, [...vals, req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Category not found' });
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: rows[0], message: 'Category updated' });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'Category name or slug already exists' });
    return next(err);
  }
});

// DELETE /api/categories/:id — admin only (blocked if dishes reference it)
router.delete('/:id', auth, requireRole('admin'), idParam(), async (req, res, next) => {
  try {
    const pool = getPool();
    const [dishes] = await pool.query('SELECT COUNT(*) AS n FROM menu_items WHERE category_id = ?', [req.params.id]);
    if (Number(dishes[0].n) > 0) return res.status(400).json({ success: false, message: 'Cannot delete a category that still has dishes. Move or delete the dishes first.' });
    const [r] = await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Category not found' });
    return res.json({ success: true, message: 'Category deleted' });
  } catch (err) { return next(err); }
});

module.exports = router;
