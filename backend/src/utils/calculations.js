// Pure, testable restaurant calculations. Money is DECIMAL(15,2) in the DB
// and arrives here as a number or numeric string — never a float accumulator
// beyond 2-decimal rounding. No DB / HTTP access in this module.
function toNum(value) { const n = Number(value); return Number.isFinite(n) ? n : 0; }
function round2(value) { return Math.round((toNum(value) + Number.EPSILON) * 100) / 100; }

const DELIVERY_FEE = 150;
const FREE_DELIVERY_THRESHOLD = 2000;
const TAX_RATE = 0.05;

/** Unit price of one dish line: base + size modifier + extras modifiers. */
function lineUnitPrice(basePrice, sizeModifier, extras) {
  let total = toNum(basePrice) + toNum(sizeModifier);
  for (const e of Array.isArray(extras) ? extras : []) total += toNum(e && e.price_modifier);
  return round2(total);
}

/**
 * Order totals.
 * items: [{ unit_price, quantity }] where unit_price already includes
 * size/add-on modifiers (see lineUnitPrice).
 * orderType: 'delivery' | 'pickup' | 'dine-in'.
 * coupon: null | { discount_percent, min_order } — applied only when
 * subtotal >= min_order.
 * Returns { subtotal, discount, delivery_fee, tax, total }.
 */
function computeOrderTotals(items, orderType, coupon) {
  const list = Array.isArray(items) ? items : [];
  let subtotal = 0;
  for (const it of list) subtotal += toNum(it && it.unit_price) * Math.max(0, Math.floor(toNum(it && it.quantity)));
  subtotal = round2(subtotal);
  let discount = 0;
  if (coupon && toNum(coupon.discount_percent) > 0 && subtotal >= toNum(coupon.min_order)) {
    discount = round2((subtotal * toNum(coupon.discount_percent)) / 100);
    if (discount > subtotal) discount = subtotal;
  }
  const afterDiscount = round2(subtotal - discount);
  const deliveryFee = orderType === 'delivery' && afterDiscount < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;
  const tax = round2(afterDiscount * TAX_RATE);
  const total = round2(afterDiscount + deliveryFee + tax);
  return { subtotal, discount, delivery_fee: deliveryFee, tax, total };
}

/** Valid order-status transitions (server-enforced). */
const ORDER_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['delivered', 'completed'],
  delivered: ['completed'],
  completed: [],
  cancelled: [],
};
function isValidStatusTransition(from, to) {
  if (!from || !to) return false;
  return (ORDER_TRANSITIONS[from] || []).includes(to);
}
function allowedNextStatuses(status) { return [...(ORDER_TRANSITIONS[status] || [])]; }

/** Table double-booking: same table + date + time slot with an active reservation. */
function isDoubleBooking(existing, tableId, date, timeSlot) {
  const list = Array.isArray(existing) ? existing : [];
  return list.some((r) => Number(r.table_id) === Number(tableId)
    && String(r.reservation_date).slice(0, 10) === String(date).slice(0, 10)
    && String(r.time_slot).slice(0, 5) === String(timeSlot).slice(0, 5)
    && ['pending', 'confirmed'].includes(r.status));
}

/** Ingredient need for an order line: qty_per_serving * quantity. */
function ingredientNeeds(dishIngredients, quantity) {
  return (Array.isArray(dishIngredients) ? dishIngredients : []).map((d) => ({
    ingredient_id: d.ingredient_id,
    needed: round2(toNum(d.qty_per_serving) * toNum(quantity)),
    stock_qty: toNum(d.stock_qty),
  }));
}
/** True when every needed ingredient has enough stock. */
function hasSufficientStock(needs) {
  return (Array.isArray(needs) ? needs : []).every((n) => toNum(n.stock_qty) >= toNum(n.needed));
}
function lowStockIngredients(ingredients) {
  return (Array.isArray(ingredients) ? ingredients : []).filter((i) => toNum(i.stock_qty) <= toNum(i.reorder_level));
}
function generateOrderNumber(seq) {
  const n = String(seq == null ? Date.now() % 100000 : seq).padStart(5, '0');
  return `ORD-${n}`;
}

module.exports = { toNum, round2, DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, TAX_RATE, lineUnitPrice, computeOrderTotals, ORDER_TRANSITIONS, isValidStatusTransition, allowedNextStatuses, isDoubleBooking, ingredientNeeds, hasSufficientStock, lowStockIngredients, generateOrderNumber };
