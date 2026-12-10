# Zaiqa Restaurant — Verification Log

Date: 2026-11-28 (build machine, Asia/Karachi)
Built by: single subagent, from the Finly (#7) template structure.

## What was verified — PASSED

| Check | Result |
|---|---|
| Backend `npm install` | 105 packages, OK |
| Frontend `npm install` | 130 packages, OK (react 18.3.1, vite 5, express 4.19, mysql2, recharts 2.15.4) |
| `node --check` on all backend `src/**/*.js` (18 files) | OK, 0 errors |
| Calculations unit tests `node backend/src/utils/calculations.test.js` | **24/24 pass** — lineUnitPrice (incl. string DECIMAL inputs), computeOrderTotals (delivery fee, free over PKR 2,000, pickup/dine-in no fee, coupon applied/ignored/min-order, coupon pushing order under free-delivery threshold, empty cart, modifiers, rounding), full status-transition matrix (valid path, dine-in ready→completed, invalid jumps, cancel rules), double-booking (same slot blocked; different table/time/date allowed; cancelled does not block), ingredient needs/stock/low-stock, order-number format |
| All 12 seed order totals verified against `computeOrderTotals` | **12/12 match** (run at build time, see seed.sql header) |
| Seed bcrypt hash verified | `bcrypt.compare('Demo1234!', hash)` → true for the hash in seed.sql |
| Frontend `npm run build` | **Succeeds, 0 errors** — 718 modules, built in ~4s. Only warning: Vite chunk-size (>500 kB, recharts — same as Finly) |
| Server starts without MySQL | Starts, logs clear `[db] WARNING`, `/api/health` → `{"success":true,"db":"unavailable","status":"ok"}` (200) |
| JWT protects routes | `GET /api/orders`, `GET /api/dashboard` without token → **401** `{"success":false,"message":"Authentication required: missing token"}` |
| Graceful DB-down behaviour | `GET /api/menu`, `POST /api/auth/login`, `POST /api/auth/register` with MySQL down → **500** `{"success":false,"message":"Internal server error"}` (no DB internals leaked), server stays up, later `/api/health` still 200 |
| Unknown route | `GET /api/nope` → **404** consistent JSON |
| Demo Mode smoke test (Node, localStorage shim, real `demoService.js` + `demoData.js`) | **20/20 pass** — menu 20 dishes, veg filter, search, cart unit price with size modifier, order totals with coupon + fee + tax (1550 − 155 + 150 + 69.75 = 1614.75), order placed pending, ingredient stock decremented by recipe, cart cleared after order, invalid status jump rejected, valid transitions, insufficient-stock order rejected, reservation created, double-booking rejected, different slot allowed, dashboard computes from orders, daily report by category/payment, CSV export header + rows |
| No TODOs / fake buttons | `grep TODO|FIXME` across backend/src, frontend/src, database → none |
| DECIMAL everywhere | schema has 12× `DECIMAL(15,2)` money columns; no FLOAT/DOUBLE column (only the comment "No FLOAT anywhere for money" matches the grep) |

## Bugs found during verification — FIXED

1. **Route-ordering bug (orders):** `GET /api/orders/coupons/validate` was defined after `GET /api/orders/:id`, so Express would match it as `:id` and return 400. Moved before `/:id`.
2. **Route-ordering bug (ingredients):** same problem for `GET /api/ingredients/movements/all` vs `/:id`. Moved before `/:id`.
3. **Smoke-test bug (test only, not app code):** the cart check found the seeded Medium biryani instead of the newly added Large one. Fixed the assertion; the app logic was already correct (unit_price 650).

## What was NOT tested (honest gaps)

- **MySQL is NOT available on this build machine.** No `mysql`/`mysqld`/`mariadbd` binaries, nothing listening on `:3306`. Therefore:
  - `database/schema.sql` and `database/seed.sql` were **never executed**; no live register/login/CRUD/order/stock-transaction flow was run against a real database. SQL was reviewed by reading, and seed order totals were verified arithmetically against the shared pricing module — but foreign keys, indexes and the transactional stock-decrement logic are **unproven against live MySQL**.
  - `docker compose up` was **not run** — Docker is not installed on this machine, so `docker-compose.yml` + both Dockerfiles are unvalidated beyond a syntax read-through. They are the recommended first-run path on a machine with Docker.
  - No live browser test was run (no browser tasks in this pipeline); pages were verified by code review + successful production build + the Node Demo Mode smoke test above.
- The Demo Mode smoke test executes the real `demoService.js`/`demoData.js` with a localStorage shim in Node; it does not render React components.

## To complete verification on a machine with MySQL/Docker

```bash
docker compose up --build        # or local MySQL steps in README.md
curl http://localhost:5000/api/health            # expect db: connected
# log in as admin@demo.pk / Demo1234!, place an order as customer@demo.pk,
# confirm ingredient stock drops, try an invalid status jump (expect 400),
# double-book a table (expect 400), export GET /api/reports/export?from=2026-11-24&to=2026-11-28
```

## Real-time update 2026-12-05

Real-time features added in place (same stack/theme, no existing feature changed). socket.io on the backend, socket.io-client on the frontend.

### What was added
- **Shared real-time layer** — `backend/src/realtime.js`: `attachRealtime(httpServer)` (JWT handshake auth with the same secret/payload as REST auth, per-user room `user:<id>` + per-role room `role:<role>`), `emitToUser(io, userId, event, payload)`, `emitDashboard(io, userId)` (fresh snapshot via shared `backend/src/utils/dashboard.js`, extracted from the dashboard route so pushed snapshots always match a REST fetch), `broadcastToRole(io, role, event, payload)`, plus `emitDashboardToStaff`, `notifyUser`, `notifyRoles`, and per-domain helpers `emitOrderChange`, `emitReservationChange`, `emitTableChange`. Server attaches socket.io to the existing HTTP server on the same port (5000).
- **Emission points (all after DB commit only)** — orders create/status/cancel (`order:created` / `order:updated`, owner + staff/admin + fresh dashboard, table status change when a table is occupied/freed); reservations create/status (`reservation:created` / `reservation:updated` + table event); tables create/update/delete (`table:created` / `table:updated` / `table:deleted`, staff/admin only). Every domain event is accompanied by a `notification` event (owner gets their own only; staff/admin get a summary).
- **Frontend** — `frontend/src/realtime/socket.js` (socket.io-client singleton, JWT in handshake auth, auto-reconnect) and `frontend/src/realtime/RealtimeContext.jsx` (`useRealtime` hook/context, `subscribe(event, fn)`; `status` is `live` / `simulated` / `offline`). `LiveIndicator` (green dot + "Live" when the socket is connected, amber "Simulated live" in Demo Mode, grey "Offline" otherwise) and `NotificationBell` (unread badge, dropdown list with timestamps, Mark all read / Clear) in the Topbar. REST fetch stays the initial load; socket events patch state live in: AdminDashboard (KPIs, charts, live-orders table via `dashboard:updated` + live activity feed, latest 10), AdminOrders + MyOrders (order created/updated patch in place), OrderTracking (timeline/status update live), AdminTables (table created/updated/deleted), AdminReservations (reservation created/updated). Vite dev proxy gained `/socket.io` (ws) alongside `/api`.
- **Demo Mode simulated live** — when no backend/socket is available, `RealtimeProvider` runs a clearly-labelled simulated feed: every ~25 s it advances one real seeded live order one workflow step in the local demo store (`demoService.advanceOrderStatus`) and dispatches the same `order:updated` / `notification` / `dashboard:updated` events with `simulated: true`; the UI labels them "Simulated live" / "Simulated" and never claims they are real server data.

### Socket events
`order:created`, `order:updated`, `reservation:created`, `reservation:updated`, `table:created`, `table:updated`, `table:deleted`, `dashboard:updated`, `notification`, `connected` (handshake ack).

### Verification (2026-12-05)
| Check | Result |
|---|---|
| Backend `npm install` (adds `socket.io`) / frontend `npm install` (adds `socket.io-client`) | OK |
| `node --check` on all backend `src/**/*.js` (now 21 files incl. `realtime.js`, `utils/dashboard.js`) | OK, 0 errors |
| Backend unit tests `node backend/src/utils/calculations.test.js` | **24/24 pass** (unchanged) |
| Frontend `npm run build` | **Succeeds, 0 errors** — only the pre-existing recharts chunk-size warning |
| Socket integration test (`/tmp/rt-test-zaiqa.cjs`, real Express app + real socket.io attach, ephemeral port) | **19/19 pass** — valid customer/staff JWTs connect; no-token and invalid-token handshakes rejected (`Authentication required: missing token` / `Invalid or expired token`); `emitToUser` reaches only the owning user; `broadcastToRole('staff')` reaches staff only; `emitOrderChange`/`emitReservationChange` deliver order + notification to owner and staff but nothing to a different customer (no cross-user leak); `emitDashboard` with DB down returns false, emits nothing, server stays up (`/api/health` still 200); `dashboard:updated` via staff role reaches staff only; HTTP `/api/orders` without token still 401 |
| Real server start (`PORT=5009`, JWT_SECRET set) | Starts on same port, `/api/health` → `{"success":true,"db":"unavailable","status":"ok"}` |
| Vite `/socket.io` proxy | Socket client connecting to the Vite dev origin (5173) with a valid JWT connects through the proxy to the backend (verified live) |
| Demo simulated tick (Node, localStorage shim, real `demoService.js` + `demoData.js`) | Seeded live orders: 7 (pending/confirmed/preparing/ready); tick advances e.g. `ORD-00001: pending → confirmed`, `computeDashboard()` recomputes and the updated order appears in `pendingOrders` |

### Files changed
Backend: `src/realtime.js` (new), `src/utils/dashboard.js` (new, snapshot extracted from route), `src/server.js` (HTTP server + attach), `src/routes/dashboard.js` (uses shared snapshot), `src/routes/orders.js`, `src/routes/reservations.js`, `src/routes/tables.js` (post-commit emits), `package.json` + `package-lock.json` (`socket.io`). Frontend: `src/realtime/socket.js` + `src/realtime/RealtimeContext.jsx` (new), `src/components/LiveIndicator.jsx` + `src/components/NotificationBell.jsx` (new), `src/components/Topbar.jsx`, `src/App.jsx` (RealtimeProvider), `src/pages/AdminDashboard.jsx`, `AdminOrders.jsx`, `OrderTracking.jsx`, `MyOrders.jsx`, `AdminTables.jsx`, `AdminReservations.jsx` (live subscriptions), `src/styles.css` (live/bell/feed styles), `vite.config.js` (`/socket.io` proxy), `package.json` + `package-lock.json` (`socket.io-client`).

### Honest gaps (not tested)
- **MySQL is NOT available on this build machine** (no `mysql`/`mysqld` binaries, nothing on `:3306`, Docker not installed) — so no live order/reservation/table flow was run against a real database. The emission code sits after `commit()` in the same handlers that were previously verified by reading, and the emit helpers + room isolation were verified live against the DB-down server, but an end-to-end `POST /api/orders` → socket event → dashboard snapshot round-trip against live MySQL is still unproven. First run on a MySQL/Docker machine should: log in as staff, place an order as a customer, and confirm the kitchen board, tracking page and dashboard KPIs update without refresh.
- No live browser test was run (no browser tasks in this pipeline); the React live wiring was verified by a successful production build + code review + the Node-level socket and demo-service tests above. The simulated feed was verified at the `demoService` level, not by watching it tick in a rendered browser.
- In Demo Mode, a user's own actions (place order, change table status) update only the page they are on until the next simulated tick; cross-page live patching in Demo Mode comes from the ~25 s simulated tick, not instantly. In live mode every change is pushed instantly.
- Port 5000 and 5173 were occupied by other running processes during verification (a sibling agent's servers), so the real-server and proxy checks were run on ports 5009/5173-after-restart respectively; the app itself still defaults to 5000/5173.
