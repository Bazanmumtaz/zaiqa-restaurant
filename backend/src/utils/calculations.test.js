// Unit tests — run: node src/utils/calculations.test.js (or npm test)
const assert = require('assert');
const { round2, lineUnitPrice, computeOrderTotals, isValidStatusTransition, allowedNextStatuses, isDoubleBooking, ingredientNeeds, hasSufficientStock, lowStockIngredients, generateOrderNumber } = require('./calculations');
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`  ok - ${name}`); }

// --- lineUnitPrice ---
check('lineUnitPrice: base only', () => assert.strictEqual(lineUnitPrice(450, 0, []), 450));
check('lineUnitPrice: size + extras', () => assert.strictEqual(lineUnitPrice(1200, 300, [{ price_modifier: 100 }, { price_modifier: 50 }]), 1650));
check('lineUnitPrice: string DECIMAL inputs', () => assert.strictEqual(lineUnitPrice('450', '150', [{ price_modifier: '80' }]), 680));

// --- computeOrderTotals ---
check('totals: delivery under free threshold (tax 5%, fee 150)', () => {
  const t = computeOrderTotals([{ unit_price: 450, quantity: 2 }, { unit_price: 300, quantity: 1 }], 'delivery', null);
  assert.deepStrictEqual(t, { subtotal: 1200, discount: 0, delivery_fee: 150, tax: 60, total: 1410 });
});
check('totals: delivery free over PKR 2,000', () => {
  const t = computeOrderTotals([{ unit_price: 1200, quantity: 2 }], 'delivery', null);
  assert.deepStrictEqual(t, { subtotal: 2400, discount: 0, delivery_fee: 0, tax: 120, total: 2520 });
});
check('totals: pickup never charges delivery fee', () => {
  const t = computeOrderTotals([{ unit_price: 450, quantity: 1 }], 'pickup', null);
  assert.deepStrictEqual(t, { subtotal: 450, discount: 0, delivery_fee: 0, tax: 22.5, total: 472.5 });
});
check('totals: dine-in never charges delivery fee', () => {
  const t = computeOrderTotals([{ unit_price: 1000, quantity: 1 }], 'dine-in', null);
  assert.strictEqual(t.delivery_fee, 0);
});
check('totals: coupon 10% applied when min_order met', () => {
  const t = computeOrderTotals([{ unit_price: 1200, quantity: 2 }], 'delivery', { discount_percent: 10, min_order: 1000 });
  // subtotal 2400, discount 240, after 2160 (>=2000 so free delivery), tax 108, total 2268
  assert.deepStrictEqual(t, { subtotal: 2400, discount: 240, delivery_fee: 0, tax: 108, total: 2268 });
});
check('totals: coupon ignored when below min_order', () => {
  const t = computeOrderTotals([{ unit_price: 450, quantity: 1 }], 'delivery', { discount_percent: 20, min_order: 1000 });
  assert.strictEqual(t.discount, 0);
  assert.deepStrictEqual(t, { subtotal: 450, discount: 0, delivery_fee: 150, tax: 22.5, total: 622.5 });
});
check('totals: coupon can push order under free-delivery threshold', () => {
  const t = computeOrderTotals([{ unit_price: 1100, quantity: 2 }], 'delivery', { discount_percent: 20, min_order: 1000 });
  // subtotal 2200, discount 440, after 1760 < 2000 -> fee 150, tax 88, total 1998
  assert.deepStrictEqual(t, { subtotal: 2200, discount: 440, delivery_fee: 150, tax: 88, total: 1998 });
});
check('totals: empty cart is zero', () => {
  assert.deepStrictEqual(computeOrderTotals([], 'delivery', null), { subtotal: 0, discount: 0, delivery_fee: 150, tax: 0, total: 150 });
});
check('totals: modifiers included via unit_price', () => {
  const unit = lineUnitPrice(1200, 300, [{ price_modifier: 100 }]); // 1600
  const t = computeOrderTotals([{ unit_price: unit, quantity: 2 }], 'pickup', null);
  assert.deepStrictEqual(t, { subtotal: 3200, discount: 0, delivery_fee: 0, tax: 160, total: 3360 });
});
check('totals: rounding to 2dp', () => assert.strictEqual(round2(100.005), 100.01));

// --- status transitions ---
check('transitions: full happy path is valid', () => {
  assert.strictEqual(isValidStatusTransition('pending', 'confirmed'), true);
  assert.strictEqual(isValidStatusTransition('confirmed', 'preparing'), true);
  assert.strictEqual(isValidStatusTransition('preparing', 'ready'), true);
  assert.strictEqual(isValidStatusTransition('ready', 'delivered'), true);
  assert.strictEqual(isValidStatusTransition('delivered', 'completed'), true);
});
check('transitions: dine-in/pickup ready -> completed is valid', () => {
  assert.strictEqual(isValidStatusTransition('ready', 'completed'), true);
});
check('transitions: invalid jumps rejected', () => {
  assert.strictEqual(isValidStatusTransition('pending', 'preparing'), false);
  assert.strictEqual(isValidStatusTransition('pending', 'ready'), false);
  assert.strictEqual(isValidStatusTransition('pending', 'delivered'), false);
  assert.strictEqual(isValidStatusTransition('confirmed', 'ready'), false);
  assert.strictEqual(isValidStatusTransition('preparing', 'delivered'), false);
  assert.strictEqual(isValidStatusTransition('delivered', 'ready'), false);
  assert.strictEqual(isValidStatusTransition('completed', 'pending'), false);
  assert.strictEqual(isValidStatusTransition('cancelled', 'confirmed'), false);
});
check('transitions: cancel allowed until preparing', () => {
  assert.strictEqual(isValidStatusTransition('pending', 'cancelled'), true);
  assert.strictEqual(isValidStatusTransition('confirmed', 'cancelled'), true);
  assert.strictEqual(isValidStatusTransition('preparing', 'cancelled'), true);
  assert.strictEqual(isValidStatusTransition('ready', 'cancelled'), false);
});
check('transitions: allowedNextStatuses', () => {
  assert.deepStrictEqual(allowedNextStatuses('pending'), ['confirmed', 'cancelled']);
  assert.deepStrictEqual(allowedNextStatuses('ready'), ['delivered', 'completed']);
  assert.deepStrictEqual(allowedNextStatuses('completed'), []);
});

// --- double booking ---
check('double-booking: same table/date/slot blocked', () => {
  const existing = [{ table_id: 2, reservation_date: '2026-11-28', time_slot: '19:00:00', status: 'confirmed' }];
  assert.strictEqual(isDoubleBooking(existing, 2, '2026-11-28', '19:00'), true);
});
check('double-booking: different table / time / date allowed', () => {
  const existing = [{ table_id: 2, reservation_date: '2026-11-28', time_slot: '19:00:00', status: 'confirmed' }];
  assert.strictEqual(isDoubleBooking(existing, 3, '2026-11-28', '19:00'), false);
  assert.strictEqual(isDoubleBooking(existing, 2, '2026-11-28', '20:00'), false);
  assert.strictEqual(isDoubleBooking(existing, 2, '2026-11-29', '19:00'), false);
});
check('double-booking: cancelled reservation does not block', () => {
  const existing = [{ table_id: 2, reservation_date: '2026-11-28', time_slot: '19:00:00', status: 'cancelled' }];
  assert.strictEqual(isDoubleBooking(existing, 2, '2026-11-28', '19:00'), false);
});

// --- ingredients ---
check('ingredients: needs scale with quantity', () => {
  const needs = ingredientNeeds([{ ingredient_id: 1, qty_per_serving: 0.25, stock_qty: 10 }, { ingredient_id: 2, qty_per_serving: 0.1, stock_qty: 0.15 }], 2);
  assert.deepStrictEqual(needs, [{ ingredient_id: 1, needed: 0.5, stock_qty: 10 }, { ingredient_id: 2, needed: 0.2, stock_qty: 0.15 }]);
  assert.strictEqual(hasSufficientStock(needs), false);
  assert.strictEqual(hasSufficientStock([needs[0]]), true);
});
check('ingredients: low-stock detection', () => {
  const low = lowStockIngredients([{ id: 1, stock_qty: 2, reorder_level: 5 }, { id: 2, stock_qty: 10, reorder_level: 5 }, { id: 3, stock_qty: 5, reorder_level: 5 }]);
  assert.deepStrictEqual(low.map((i) => i.id), [1, 3]);
});
check('order number format', () => assert.strictEqual(generateOrderNumber(7), 'ORD-00007'));

console.log(`\n${passed} tests passed`);
