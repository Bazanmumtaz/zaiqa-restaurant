const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireRole } = auth;
const router = express.Router();

function csvEscape(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// GET /api/reports/daily?date=YYYY-MM-DD — sales summary for one day
router.get('/daily', auth, requireRole('staff', 'admin'), async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const pool = getPool();
    const [summary] = await pool.query(`SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue,
      COALESCE(SUM(CASE WHEN status != 'cancelled' THEN subtotal ELSE 0 END), 0) AS subtotal,
      COALESCE(SUM(CASE WHEN status != 'cancelled' THEN tax ELSE 0 END), 0) AS tax,
      COALESCE(SUM(CASE WHEN status != 'cancelled' THEN delivery_fee ELSE 0 END), 0) AS delivery_fees,
      COALESCE(SUM(CASE WHEN status != 'cancelled' THEN discount ELSE 0 END), 0) AS discounts,
      COALESCE(AVG(CASE WHEN status != 'cancelled' THEN total ELSE NULL END), 0) AS avg_order_value
      FROM orders WHERE DATE(created_at) = ?`, [date]);
    const [byCategory] = await pool.query(`SELECT c.name AS category, SUM(oi.quantity) AS qty, SUM(oi.line_total) AS revenue
      FROM order_items oi JOIN menu_items m ON m.id = oi.menu_item_id JOIN categories c ON c.id = m.category_id
      JOIN orders o ON o.id = oi.order_id WHERE DATE(o.created_at) = ? AND o.status != 'cancelled' GROUP BY c.name ORDER BY revenue DESC`, [date]);
    const [byPayment] = await pool.query(`SELECT payment_method, COUNT(*) AS orders, SUM(total) AS revenue FROM orders
      WHERE DATE(created_at) = ? AND status != 'cancelled' GROUP BY payment_method`, [date]);
    const [byStatus] = await pool.query('SELECT status, COUNT(*) AS count FROM orders WHERE DATE(created_at) = ? GROUP BY status', [date]);
    return res.json({ success: true, data: { date, summary: { ...summary[0], orders: Number(summary[0].orders), revenue: Number(summary[0].revenue), subtotal: Number(summary[0].subtotal), tax: Number(summary[0].tax), delivery_fees: Number(summary[0].delivery_fees), discounts: Number(summary[0].discounts), avg_order_value: Number(summary[0].avg_order_value) },
      byCategory: byCategory.map((r) => ({ ...r, qty: Number(r.qty), revenue: Number(r.revenue) })),
      byPayment: byPayment.map((r) => ({ ...r, orders: Number(r.orders), revenue: Number(r.revenue) })),
      byStatus: byStatus.map((r) => ({ ...r, count: Number(r.count) })) } });
  } catch (err) { return next(err); }
});

// GET /api/reports/range?from=YYYY-MM-DD&to=YYYY-MM-DD — period summary + daily series
router.get('/range', auth, requireRole('staff', 'admin'), async (req, res, next) => {
  try {
    const from = req.query.from || new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const to = req.query.to || new Date().toISOString().slice(0, 10);
    const pool = getPool();
    const [summary] = await pool.query(`SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue,
      COALESCE(AVG(CASE WHEN status != 'cancelled' THEN total ELSE NULL END), 0) AS avg_order_value FROM orders WHERE DATE(created_at) BETWEEN ? AND ?`, [from, to]);
    const [daily] = await pool.query(`SELECT DATE(created_at) AS date, COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue
      FROM orders WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY DATE(created_at) ORDER BY date`, [from, to]);
    const [byCategory] = await pool.query(`SELECT c.name AS category, SUM(oi.quantity) AS qty, SUM(oi.line_total) AS revenue
      FROM order_items oi JOIN menu_items m ON m.id = oi.menu_item_id JOIN categories c ON c.id = m.category_id
      JOIN orders o ON o.id = oi.order_id WHERE DATE(o.created_at) BETWEEN ? AND ? AND o.status != 'cancelled' GROUP BY c.name ORDER BY revenue DESC`, [from, to]);
    const [byPayment] = await pool.query(`SELECT payment_method, COUNT(*) AS orders, SUM(total) AS revenue FROM orders
      WHERE DATE(created_at) BETWEEN ? AND ? AND status != 'cancelled' GROUP BY payment_method`, [from, to]);
    return res.json({ success: true, data: { from, to, summary: { orders: Number(summary[0].orders), revenue: Number(summary[0].revenue), avg_order_value: Number(summary[0].avg_order_value) },
      daily: daily.map((r) => ({ ...r, orders: Number(r.orders), revenue: Number(r.revenue) })),
      byCategory: byCategory.map((r) => ({ ...r, qty: Number(r.qty), revenue: Number(r.revenue) })),
      byPayment: byPayment.map((r) => ({ ...r, orders: Number(r.orders), revenue: Number(r.revenue) })) } });
  } catch (err) { return next(err); }
});

// GET /api/reports/export?from=&to= — CSV export of orders in range
router.get('/export', auth, requireRole('staff', 'admin'), async (req, res, next) => {
  try {
    const from = req.query.from || new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const to = req.query.to || new Date().toISOString().slice(0, 10);
    const pool = getPool();
    const [rows] = await pool.query(`SELECT o.order_number, o.created_at, u.name AS customer, o.order_type, o.status, o.subtotal, o.discount, o.delivery_fee, o.tax, o.total, o.payment_method, o.payment_status
      FROM orders o JOIN users u ON u.id = o.user_id WHERE DATE(o.created_at) BETWEEN ? AND ? ORDER BY o.created_at`, [from, to]);
    const header = ['Order Number', 'Date', 'Customer', 'Type', 'Status', 'Subtotal (PKR)', 'Discount (PKR)', 'Delivery Fee (PKR)', 'Tax (PKR)', 'Total (PKR)', 'Payment Method', 'Payment Status'];
    const lines = [header.map(csvEscape).join(',')];
    let totalRevenue = 0;
    for (const r of rows) {
      if (r.status !== 'cancelled') totalRevenue += Number(r.total);
      lines.push([r.order_number, r.created_at, r.customer, r.order_type, r.status, r.subtotal, r.discount, r.delivery_fee, r.tax, r.total, r.payment_method, r.payment_status].map(csvEscape).join(','));
    }
    lines.push('');
    lines.push(['', '', '', '', '', '', '', '', 'Total revenue (excl. cancelled)', totalRevenue.toFixed(2), '', ''].map(csvEscape).join(','));
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="restaurant-sales-${from}-to-${to}.csv"`);
    return res.send(lines.join('\n'));
  } catch (err) { return next(err); }
});
module.exports = router;
