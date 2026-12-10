const express = require('express');
const { getPool } = require('../config/db');
const { getDashboardData } = require('../utils/dashboard');
const auth = require('../middleware/auth');
const { requireRole } = auth;
const router = express.Router();

// GET /api/dashboard — staff/admin sales dashboard (all figures computed from orders, never hardcoded)
router.get('/', auth, requireRole('staff', 'admin'), async (req, res, next) => {
  try {
    const data = await getDashboardData(getPool());
    return res.json({ success: true, data });
  } catch (err) { return next(err); }
});
module.exports = router;
