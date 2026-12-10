const mysql = require('mysql2/promise');
let pool = null;
let dbAvailable = false;
function getPool() {
  if (pool) return pool;
  pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'change-me',
    database: process.env.DB_NAME || 'restaurant_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: false,
    dateStrings: true,
  });
  pool.on('error', (err) => console.error('[db] pool error:', err.message));
  return pool;
}
async function testConnection() {
  try {
    const p = getPool();
    const conn = await p.getConnection();
    try { await conn.ping(); } finally { conn.release(); }
    dbAvailable = true;
    return true;
  } catch (err) { dbAvailable = false; return false; }
}
function isDbAvailable() { return dbAvailable; }
module.exports = { getPool, testConnection, isDbAvailable };
