const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { handleValidationErrors, registerValidation, loginValidation } = require('../middleware/validate');
const router = express.Router();

function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET || 'change-me-in-production', { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}
function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email, role: row.role, phone: row.phone || null, address: row.address || null, is_active: !!row.is_active, created_at: row.created_at };
}

// POST /api/auth/register — public registration is customer-only.
router.post('/register', registerValidation, handleValidationErrors, async (req, res, next) => {
  const { name, email, password, phone, address } = req.body;
  let conn;
  try {
    const pool = getPool();
    conn = await pool.getConnection();
    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) return res.status(400).json({ success: false, message: 'Email is already registered' });
    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await conn.query('INSERT INTO users (name, email, password_hash, role, phone, address) VALUES (?, ?, ?, ?, ?, ?)', [name, email, passwordHash, 'customer', phone || null, address || null]);
    const [rows] = await conn.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
    const user = publicUser(rows[0]);
    return res.status(201).json({ success: true, data: { user, token: signToken(user) }, message: 'Account created' });
  } catch (err) {
    return next(err);
  } finally { if (conn) conn.release(); }
});

// POST /api/auth/login
router.post('/login', loginValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.status(401).json({ success: false, message: 'Invalid email or password' });
    const user = rows[0];
    if (!user.is_active) return res.status(403).json({ success: false, message: 'Account is deactivated. Contact the restaurant.' });
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ success: false, message: 'Invalid email or password' });
    return res.json({ success: true, data: { user: publicUser(user), token: signToken(user) }, message: 'Logged in' });
  } catch (err) { return next(err); }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, data: { user: publicUser(rows[0]) } });
  } catch (err) { return next(err); }
});

// PUT /api/auth/me — update own profile
router.put('/me', auth, async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;
    const pool = getPool();
    await pool.query('UPDATE users SET name = COALESCE(?, name), phone = ?, address = ? WHERE id = ?', [name || null, phone || null, address || null, req.user.id]);
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    return res.json({ success: true, data: { user: publicUser(rows[0]) }, message: 'Profile updated' });
  } catch (err) { return next(err); }
});

module.exports = router;
