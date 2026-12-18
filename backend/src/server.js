require('dotenv').config();
const express = require('express');
const http = require('http');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const { testConnection, isDbAvailable } = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { attachRealtime } = require('./realtime');

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));

// Health — reports live DB status; never 500s just because MySQL is down.
app.get('/api/health', async (req, res) => {
  const connected = await testConnection();
  res.json({ success: true, db: connected ? 'connected' : 'unavailable', status: 'ok', timestamp: new Date().toISOString(), uptime_seconds: Math.round(process.uptime()) });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/menu', require('./routes/menu'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/reservations', require('./routes/reservations'));
app.use('/api/tables', require('./routes/tables'));
app.use('/api/ingredients', require('./routes/ingredients'));
app.use('/api/staff', require('./routes/staff'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/reports', require('./routes/reports'));

app.use(notFound);
app.use(errorHandler);

async function start() {
  const requiredEnv = [
    'DB_HOST',
    'DB_PORT',
    'DB_USER',
    'DB_PASSWORD',
    'DB_NAME',
    'JWT_SECRET'
  ];

  const missing = requiredEnv.filter(
    key => !process.env[key] || !process.env[key].trim()
  );

  if (missing.length > 0) {
    throw new Error(
      'Missing required environment variables: ' + missing.join(', ')
    );
  }

  if (
    process.env.JWT_SECRET.length < 32 ||
    process.env.JWT_SECRET === 'change-me-in-production'
  ) {
    throw new Error('JWT_SECRET must be securely configured');
  }

  if (process.env.DB_PASSWORD === 'change-me') {
    throw new Error('DB_PASSWORD must be securely configured');
  }

  const connected = await testConnection();
  if (connected) console.log('[db] MySQL connected');
  else console.warn('[db] WARNING: MySQL connection failed — server will still start, but /api/* routes that need the database will return errors until MySQL is available. Check DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME in .env and that MySQL is running, then run database/schema.sql + database/seed.sql.');
  const server = http.createServer(app);
  attachRealtime(server);
  server.listen(PORT, () => {
    console.log(`[server] Restaurant Ordering backend listening on port ${PORT} (db: ${isDbAvailable() ? 'connected' : 'unavailable'})`);
  });
}

process.on('unhandledRejection', (err) => {
  console.error('[server] unhandled rejection (server stays up):', err && err.message ? err.message : err);
});

if (require.main === module) {
  start().catch((err) => { console.error('[server] Failed to start:', err); process.exit(1); });
}
module.exports = app;
