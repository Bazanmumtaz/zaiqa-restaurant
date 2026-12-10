const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { handleValidationErrors, idParam, cartValidation } = require('../middleware/validate');
const { lineUnitPrice } = require('../utils/calculations');
const router = express.Router();

const CART_SQL = `SELECT ci.*, m.name, m.description, m.price, m.image_url, m.is_veg, m.spicy_level, m.is_available, m.category_id, c.name AS category_name
  FROM cart_items ci JOIN menu_items m ON m.id = ci.menu_item_id LEFT JOIN categories c ON c.id = m.category_id WHERE ci.user_id = ? ORDER BY ci.id`;

function parseCustomization(row) {
  let cust = {};
  try { cust = JSON.parse(row.customization || '{}'); } catch (_) { cust = {}; }
  return cust;
}
async function cartWithTotals(pool, userId) {
  const [rows] = await pool.query(CART_SQL, [userId]);
  const items = [];
  for (const r of rows) {
    const cust = parseCustomization(r);
    const [opts] = await pool.query('SELECT * FROM dish_options WHERE menu_item_id = ?', [r.menu_item_id]);
    const sizeOpt = opts.find((o) => o.option_type === 'size' && o.name === cust.size);
    const extraOpts = opts.filter((o) => o.option_type === 'extra' && Array.isArray(cust.extras) && cust.extras.includes(o.name));
    const unitPrice = lineUnitPrice(r.price, sizeOpt ? sizeOpt.price_modifier : 0, extraOpts);
    items.push({ ...r, customization_parsed: cust, unit_price: unitPrice, line_total: Number((unitPrice * r.quantity).toFixed(2)) });
  }
  return items;
}

// GET /api/cart — own cart
router.get('/', auth, async (req, res, next) => {
  try {
    const pool = getPool();
    const items = await cartWithTotals(pool, req.user.id);
    return res.json({ success: true, data: items });
  } catch (err) { return next(err); }
});

// POST /api/cart — add (merges same dish + same customization)
router.post('/', auth, cartValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { menu_item_id, quantity, customization } = req.body;
    const pool = getPool();
    const [dishes] = await pool.query('SELECT id, is_available FROM menu_items WHERE id = ?', [menu_item_id]);
    if (dishes.length === 0) return res.status(404).json({ success: false, message: 'Dish not found' });
    if (!dishes[0].is_available) return res.status(400).json({ success: false, message: 'Dish is currently unavailable' });
    const custText = customization ? (typeof customization === 'string' ? customization : JSON.stringify(customization)) : null;
    const [existing] = await pool.query('SELECT id, quantity FROM cart_items WHERE user_id = ? AND menu_item_id = ? AND (customization <=> ?)', [req.user.id, menu_item_id, custText]);
    if (existing.length > 0) {
      await pool.query('UPDATE cart_items SET quantity = LEAST(50, quantity + ?) WHERE id = ?', [quantity, existing[0].id]);
    } else {
      await pool.query('INSERT INTO cart_items (user_id, menu_item_id, quantity, customization) VALUES (?, ?, ?, ?)', [req.user.id, menu_item_id, quantity, custText]);
    }
    const items = await cartWithTotals(pool, req.user.id);
    return res.status(201).json({ success: true, data: items, message: 'Added to cart' });
  } catch (err) { return next(err); }
});

// PUT /api/cart/:id — change quantity / customization
router.put('/:id', auth, idParam(), async (req, res, next) => {
  try {
    const { quantity, customization } = req.body;
    const pool = getPool();
    const [owned] = await pool.query('SELECT id FROM cart_items WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (owned.length === 0) return res.status(404).json({ success: false, message: 'Cart item not found' });
    if (quantity !== undefined) {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) return res.status(400).json({ success: false, message: 'quantity must be 1-50' });
      await pool.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [quantity, req.params.id]);
    }
    if (customization !== undefined) {
      await pool.query('UPDATE cart_items SET customization = ? WHERE id = ?', [typeof customization === 'string' ? customization : JSON.stringify(customization), req.params.id]);
    }
    const items = await cartWithTotals(pool, req.user.id);
    return res.json({ success: true, data: items, message: 'Cart updated' });
  } catch (err) { return next(err); }
});

// DELETE /api/cart/:id — remove one line
router.delete('/:id', auth, idParam(), async (req, res, next) => {
  try {
    const pool = getPool();
    const [r] = await pool.query('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (r.affectedRows === 0) return res.status(404).json({ success: false, message: 'Cart item not found' });
    return res.json({ success: true, message: 'Removed from cart' });
  } catch (err) { return next(err); }
});

// DELETE /api/cart — clear whole cart
router.delete('/', auth, async (req, res, next) => {
  try {
    const pool = getPool();
    await pool.query('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    return res.json({ success: true, message: 'Cart cleared' });
  } catch (err) { return next(err); }
});

module.exports = router;
