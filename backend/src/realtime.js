// Real-time layer (socket.io).
// - Sockets are JWT-authenticated with the same secret / payload shape as the
//   REST auth middleware. No token or a bad token => handshake rejected.
// - Every socket joins a per-user room (`user:<id>`) and a per-role room
//   (`role:staff` / `role:admin` / `role:customer`). Private data is only ever
//   emitted to the owning user's room; staff/admin summaries go to role rooms.
// - Callers MUST emit only AFTER the DB transaction has committed.
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const { getPool } = require('./config/db');
const { getDashboardData } = require('./utils/dashboard');

let io = null;

const userRoom = (userId) => `user:${userId}`;
const roleRoom = (role) => `role:${role}`;
const now = () => new Date().toISOString();
const money = (n) => `PKR ${Number(n || 0).toLocaleString('en-PK')}`;

function attachRealtime(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true },
  });
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required: missing token'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'change-me-in-production');
      socket.user = { id: decoded.id, email: decoded.email, role: decoded.role };
      return next();
    } catch (err) {
      return next(new Error('Invalid or expired token'));
    }
  });
  io.on('connection', (socket) => {
    socket.join(userRoom(socket.user.id));
    if (socket.user.role) socket.join(roleRoom(socket.user.role));
    socket.emit('connected', { userId: socket.user.id, role: socket.user.role, at: now() });
  });
  return io;
}

function getIO() { return io; }
function target(s) { return s || io; }

function emitToUser(ioInstance, userId, event, payload) {
  const s = target(ioInstance);
  if (!s) return false;
  s.to(userRoom(userId)).emit(event, payload);
  return true;
}

function broadcastToRole(ioInstance, role, event, payload) {
  const s = target(ioInstance);
  if (!s) return false;
  s.to(roleRoom(role)).emit(event, payload);
  return true;
}

// Push a fresh dashboard snapshot to one (staff/admin) user. Returns false
// (and logs) when the DB is down instead of crashing the request.
async function emitDashboard(ioInstance, userId) {
  const s = target(ioInstance);
  if (!s) return false;
  try {
    const dashboard = await getDashboardData(getPool());
    s.to(userRoom(userId)).emit('dashboard:updated', { dashboard, at: now() });
    return true;
  } catch (err) {
    console.error('[realtime] dashboard snapshot failed:', err.message);
    return false;
  }
}

// Same snapshot to every connected staff/admin dashboard.
async function emitDashboardToStaff(ioInstance) {
  const s = target(ioInstance);
  if (!s) return false;
  try {
    const dashboard = await getDashboardData(getPool());
    s.to(roleRoom('staff')).emit('dashboard:updated', { dashboard, at: now() });
    s.to(roleRoom('admin')).emit('dashboard:updated', { dashboard, at: now() });
    return true;
  } catch (err) {
    console.error('[realtime] dashboard snapshot failed:', err.message);
    return false;
  }
}

function notifyUser(ioInstance, userId, notification) {
  return emitToUser(ioInstance, userId, 'notification', { ...notification, at: notification.at || now() });
}
function notifyRoles(ioInstance, roles, notification) {
  let ok = false;
  for (const role of roles) ok = broadcastToRole(ioInstance, role, 'notification', { ...notification, at: notification.at || now() }) || ok;
  return ok;
}

function orderLabel(order) {
  return order.order_number || `#${order.id}`;
}

// Order created / status-changed / cancelled. Owner gets their own order only;
// staff + admin get the order (with customer name) and a fresh dashboard.
function emitOrderChange(ioInstance, event, order) {
  const s = target(ioInstance);
  if (!s || !order) return;
  const payload = { order, at: now() };
  emitToUser(s, order.user_id, event, payload);
  broadcastToRole(s, 'staff', event, payload);
  broadcastToRole(s, 'admin', event, payload);
  notifyUser(s, order.user_id, {
    id: `order-${order.id}-${Date.now()}`, kind: 'order',
    title: `Order ${orderLabel(order)} — ${order.status}`,
    message: event === 'order:created'
      ? `Your ${order.order_type} order for ${money(order.total)} is ${order.status}.`
      : `Your order for ${money(order.total)} is now ${order.status}.`,
    orderId: order.id, orderNumber: order.order_number,
  });
  notifyRoles(s, ['staff', 'admin'], {
    id: `order-staff-${order.id}-${Date.now()}`, kind: 'order',
    title: event === 'order:created' ? `New order ${orderLabel(order)}` : `Order ${orderLabel(order)} — ${order.status}`,
    message: `${order.customer_name || 'A customer'} · ${order.order_type} · ${money(order.total)} · ${order.status}.`,
    orderId: order.id, orderNumber: order.order_number,
  });
  emitDashboardToStaff(s);
}

// Reservation created / status-changed. Owner gets their own reservation only.
function emitReservationChange(ioInstance, event, reservation) {
  const s = target(ioInstance);
  if (!s || !reservation) return;
  const payload = { reservation, at: now() };
  emitToUser(s, reservation.user_id, event, payload);
  broadcastToRole(s, 'staff', event, payload);
  broadcastToRole(s, 'admin', event, payload);
  const when = `${reservation.reservation_date} at ${String(reservation.time_slot).slice(0, 5)}`;
  notifyUser(s, reservation.user_id, {
    id: `res-${reservation.id}-${Date.now()}`, kind: 'reservation',
    title: `Reservation — ${reservation.status}`,
    message: `Your table ${reservation.table_number || ''} booking for ${when} (${reservation.guests} guests) is ${reservation.status}.`,
    reservationId: reservation.id,
  });
  notifyRoles(s, ['staff', 'admin'], {
    id: `res-staff-${reservation.id}-${Date.now()}`, kind: 'reservation',
    title: event === 'reservation:created' ? 'New reservation' : `Reservation — ${reservation.status}`,
    message: `${reservation.customer_name || 'A customer'} · Table ${reservation.table_number || '?'} · ${when} · ${reservation.guests} guests.`,
    reservationId: reservation.id,
  });
  emitDashboardToStaff(s);
}

// Table created / updated / deleted. Staff + admin only (customers see table
// status through their own orders / reservations).
function emitTableChange(ioInstance, event, table) {
  const s = target(ioInstance);
  if (!s || !table) return;
  const payload = { table, at: now() };
  broadcastToRole(s, 'staff', event, payload);
  broadcastToRole(s, 'admin', event, payload);
  if (event !== 'table:deleted') {
    notifyRoles(s, ['staff', 'admin'], {
      id: `table-${table.id}-${Date.now()}`, kind: 'table',
      title: `Table ${table.table_number} — ${table.status}`,
      message: `Table ${table.table_number} (seats ${table.capacity}) is now ${table.status}.`,
      tableId: table.id,
    });
  }
  emitDashboardToStaff(s);
}

module.exports = {
  attachRealtime, getIO, emitToUser, emitDashboard, broadcastToRole,
  emitDashboardToStaff, notifyUser, notifyRoles,
  emitOrderChange, emitReservationChange, emitTableChange,
};
