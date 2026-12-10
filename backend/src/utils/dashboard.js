// Shared dashboard snapshot — the exact numbers the GET /api/dashboard route
// returns, reused by the real-time layer so a pushed snapshot always matches
// a fresh REST fetch. All figures are computed from orders, never hardcoded.
async function getDashboardData(pool) {
  const [today] = await pool.query(`SELECT COUNT(*) AS orders_today, COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue_today,
    COALESCE(AVG(CASE WHEN status != 'cancelled' THEN total ELSE NULL END), 0) AS avg_order_value FROM orders WHERE DATE(created_at) = CURDATE()`);
  const [week] = await pool.query(`SELECT COUNT(*) AS orders_week, COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue_week FROM orders WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`);
  const [byStatus] = await pool.query('SELECT status, COUNT(*) AS count FROM orders GROUP BY status ORDER BY count DESC');
  const [topDishes] = await pool.query(`SELECT m.id, m.name, m.price, SUM(oi.quantity) AS qty_sold, SUM(oi.line_total) AS revenue
    FROM order_items oi JOIN menu_items m ON m.id = oi.menu_item_id JOIN orders o ON o.id = oi.order_id
    WHERE o.status != 'cancelled' GROUP BY m.id, m.name, m.price ORDER BY qty_sold DESC LIMIT 8`);
  const [daily] = await pool.query(`SELECT DATE(created_at) AS date, COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue
    FROM orders WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY) GROUP BY DATE(created_at) ORDER BY date`);
  const [byType] = await pool.query("SELECT order_type, COUNT(*) AS count, COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS revenue FROM orders GROUP BY order_type");
  const [lowStock] = await pool.query('SELECT id, name, unit, stock_qty, reorder_level FROM ingredients WHERE stock_qty <= reorder_level ORDER BY stock_qty ASC');
  const [pending] = await pool.query(`SELECT o.*, u.name AS customer_name FROM orders o JOIN users u ON u.id = o.user_id WHERE o.status IN ('pending','confirmed','preparing','ready') ORDER BY o.created_at ASC LIMIT 10`);
  const [todayReservations] = await pool.query(`SELECT COUNT(*) AS n FROM reservations WHERE reservation_date = CURDATE() AND status IN ('pending','confirmed')`);
  const [counts] = await pool.query('SELECT (SELECT COUNT(*) FROM menu_items) AS dishes, (SELECT COUNT(*) FROM users WHERE role = \'customer\') AS customers, (SELECT COUNT(*) FROM restaurant_tables) AS tables');
  return {
    todayRevenue: Number(today[0].revenue_today), ordersToday: Number(today[0].orders_today),
    avgOrderValue: Number(today[0].avg_order_value), revenueWeek: Number(week[0].revenue_week), ordersWeek: Number(week[0].orders_week),
    ordersByStatus: byStatus.map((r) => ({ status: r.status, count: Number(r.count) })),
    topDishes: topDishes.map((r) => ({ ...r, qty_sold: Number(r.qty_sold), revenue: Number(r.revenue) })),
    dailyRevenue: daily.map((r) => ({ date: r.date, orders: Number(r.orders), revenue: Number(r.revenue) })),
    ordersByType: byType.map((r) => ({ order_type: r.order_type, count: Number(r.count), revenue: Number(r.revenue) })),
    lowStock, pendingOrders: pending, reservationsToday: Number(todayReservations[0].n),
    counts: { dishes: Number(counts[0].dishes), customers: Number(counts[0].customers), tables: Number(counts[0].tables) },
  };
}
module.exports = { getDashboardData };
