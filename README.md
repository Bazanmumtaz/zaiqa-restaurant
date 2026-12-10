# Zaiqa Restaurant — Restaurant Management & Food Ordering System

A complete full-stack restaurant management and food ordering web app for
Pakistan (currency **PKR**), built with **React 18 + Vite**,
**Node.js 20 + Express**, and **MySQL 8**. Project #9 in Bazan's
internship portfolio, built on the same proven structure as Finly
(#7, the finance tracker).

## Features (all end-to-end)

**Customer**
1. Restaurant homepage — hero, chef's picks, browse-by-category.
2. Menu browsing with search + filters (category, veg/non-veg, spicy level 0–3, price range).
3. Dish detail + customization — size (small/medium/large) with price modifiers, extras/add-ons with prices, special instructions, quantity.
4. Shopping cart — DB `cart_items` for logged-in users, localStorage fallback in Demo Mode.
5. Checkout — delivery, pickup or dine-in (table selection), delivery address, time slot, coupon code, payment **simulated only** (clearly labelled "Simulated payment (demo only)" — no money is ever charged).
6. Order tracking — status timeline (Pending → Confirmed → Preparing → Ready → Delivered/Completed).
7. Customer account + order history, table reservations (double-booking prevented).

**Staff / Admin (owner-manager)**
8. Dashboard — today's revenue, orders today, average order value, top dishes, orders by status, 14-day revenue chart, low-stock alerts, live orders.
9. Menu management — full dish CRUD (name, description, category, price, image URL, veg flag, spicy level, availability, prep time) + size/extra options + recipe linkage; category CRUD.
10. Order management — status workflow enforced server-side (invalid jumps return 400); kanban-style board with advance-status buttons.
11. Table management — number, capacity, status (available/occupied/reserved); dine-in orders occupy a table and free it on completion/cancellation.
12. Reservations — confirm / complete / cancel; same table + date + time slot cannot be double-booked.
13. Customer management — list with order counts and lifetime spend, plus per-customer order history.
14. Daily sales reports — by date, by category, by payment method, period report + **CSV export**.
15. Ingredient inventory — stock qty/unit/reorder level/cost, low-stock alerts, stock-in/out/adjustment movements, and **recipe consumption: placing an order decrements ingredient stock inside a DB transaction and rejects the order if any ingredient is insufficient**.
16. Staff management — admin creates staff/admin users and toggles accounts active/inactive.

**Order pricing** — item subtotal (base + size/add-on modifiers) + delivery fee PKR 150 (free over PKR 2,000 after discount) + 5% tax − coupon discount (coupons table: `WELCOME10` 10% off ≥ PKR 1,000, `EID20` 20% off ≥ PKR 3,000).

## Architecture

```
┌──────────────────────┐   REST /api (JWT Bearer)   ┌──────────────────────┐
│  React 18 + Vite     │ ─────────────────────────▶ │  Express + Node 20   │
│  recharts, axios,    │ ◀───────────────────────── │  mysql2/promise pool │
│  react-router-dom    │   JSON {success,data}      │  JWT · bcryptjs      │
│  Demo Mode fallback  │                            │  express-validator   │
│  (localStorage seed) │                            │  DB transactions     │
└──────────────────────┘                            └──────────┬───────────┘
                                                               │ SQL
                                                    ┌──────────▼───────────┐
                                                    │  MySQL 8 · restaurant│
                                                    │  _db · DECIMAL(15,2) │
                                                    │  15 tables, FKs      │
                                                    └──────────────────────┘
```

## Quick start (Docker — recommended)

```bash
docker compose up --build
# Frontend http://localhost:5173 · Backend http://localhost:5000/api/health
```

## Local run (without Docker)

```bash
# 1. MySQL 8: create the database and seed it
mysql -u root -p < database/schema.sql
mysql -u root -p restaurant_db < database/seed.sql

# 2. Backend
cd backend && cp .env.example .env   # set DB_PASSWORD / JWT_SECRET
npm install && npm start             # http://localhost:5000

# 3. Frontend (new terminal)
cd frontend && npm install && npm run dev   # http://localhost:5173
```

## Demo logins (all password `Demo1234!`)

| Role | Email |
|---|---|
| Admin (owner/manager) | `admin@demo.pk` |
| Staff (kitchen/waiter) | `staff@demo.pk` |
| Customer | `customer@demo.pk` |

If the backend is not running, the frontend automatically falls back to
**Demo Mode** (visible banner): the full menu/cart/checkout/order workflow
runs against localStorage sample data, including totals, status flow,
ingredient stock decrement and double-booking prevention.

## API overview

| Route | Access |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | public / auth |
| `GET /api/categories`, `POST/PUT/DELETE /api/categories/:id` | public / admin |
| `GET /api/menu`, `GET /api/menu/:id`, `POST/PUT/DELETE /api/menu/:id`, `PATCH /api/menu/:id/availability` | public / staff+admin |
| `GET/POST/PUT/DELETE /api/cart` | customer (own cart) |
| `GET /api/orders`, `POST /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id/status`, `POST /api/orders/:id/cancel`, `GET /api/orders/coupons/validate` | auth / staff+admin for status |
| `GET/POST /api/reservations`, `PATCH /api/reservations/:id/status` | auth |
| `GET /api/tables`, `POST/PUT/DELETE /api/tables/:id` | public / admin |
| `GET/POST/PUT/DELETE /api/ingredients`, `POST /api/ingredients/:id/stock`, `GET /api/ingredients/movements/all` | staff+admin |
| `GET /api/staff`, `POST /api/staff`, `PATCH /api/staff/:id/active`, `DELETE /api/staff/:id`, `GET /api/staff/customers[/:id]` | admin / staff+admin |
| `GET /api/dashboard` | staff+admin |
| `GET /api/reports/daily`, `GET /api/reports/range`, `GET /api/reports/export` (CSV) | staff+admin |
| `GET /api/health` | public — `{ success, db: "connected" | "unavailable", status }` |

All responses are `{ success, data?, message? }` (plus `pagination` on list
endpoints). Unauthenticated requests return 401; invalid order-status
transitions and double-bookings return 400.

## DB-down safety

The server never crashes when MySQL is down: `pool.getConnection()` is
only ever called inside try/catch with guarded rollback/release,
`pool.on('error')` is attached, and `process.on('unhandledRejection')`
logs and keeps the server up. `/api/health` reports `db: "unavailable"`
and DB routes return a graceful 500.

## Verification

See `VERIFICATION.md` — what was actually run on the build machine, what
passed, and the honest gaps (no live MySQL or Docker on the build machine,
so schema/seed were never executed live).
Automatic Jenkins deployment test.
