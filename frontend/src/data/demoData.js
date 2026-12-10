// Zaiqa Restaurant demo seed — mirrors database/seed.sql (PKR).
// Dashboard / report numbers are NEVER hardcoded: demoService computes
// them from these orders with the same logic as the real API.
export const DEMO_USERS = [
  { id: 1, name: 'Restaurant Owner', email: 'admin@demo.pk', role: 'admin', phone: '0300-1111111', address: 'Main Boulevard, Lahore' },
  { id: 2, name: 'Ayesha Khan', email: 'staff@demo.pk', role: 'staff', phone: '0300-2222222', address: 'Gulberg, Lahore' },
  { id: 3, name: 'Bilal Ahmed', email: 'bilal@demo.pk', role: 'staff', phone: '0300-3333333', address: 'Model Town, Lahore' },
  { id: 4, name: 'Ahmed Raza', email: 'customer@demo.pk', role: 'customer', phone: '0300-4444444', address: 'DHA Phase 5, Lahore' },
  { id: 5, name: 'Sara Malik', email: 'sara@demo.pk', role: 'customer', phone: '0300-5555555', address: 'Johar Town, Lahore' },
  { id: 6, name: 'Usman Tariq', email: 'usman@demo.pk', role: 'customer', phone: '0300-6666666', address: 'Cantt, Lahore' },
]
export const DEMO_CREDENTIALS = [
  { email: 'admin@demo.pk', password: 'Demo1234!', role: 'admin' },
  { email: 'staff@demo.pk', password: 'Demo1234!', role: 'staff' },
  { email: 'customer@demo.pk', password: 'Demo1234!', role: 'customer' },
]
export const CATEGORIES = [
  { id: 1, name: 'BBQ', slug: 'bbq', description: 'Charcoal-grilled tikka, kabab and boti.' },
  { id: 2, name: 'Karahi', slug: 'karahi', description: 'Desi karahi and biryani, cooked fresh.' },
  { id: 3, name: 'Fast Food', slug: 'fast-food', description: 'Burgers, shawarma, broast, pasta and fries.' },
  { id: 4, name: 'Desserts', slug: 'desserts', description: 'Gulab jamun, kulfi falooda and more.' },
  { id: 5, name: 'Drinks', slug: 'drinks', description: 'Lassi, mint margarita and cold drinks.' },
]
export const MENU = [
  { id: 1, name: 'Chicken Tikka', description: 'Charcoal-grilled chicken leg piece marinated overnight in yogurt and spices.', category_id: 1, price: 550, image_url: 'https://images.unsplash.com/photo-1599487488170-440de736dd63?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 2, prep_time_minutes: 25, is_available: 1 },
  { id: 2, name: 'Seekh Kabab (4 pcs)', description: 'Juicy beef seekh kababs grilled over charcoal, served with onions and chutney.', category_id: 1, price: 650, image_url: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 2, prep_time_minutes: 20, is_available: 1 },
  { id: 3, name: 'Malai Boti', description: 'Creamy, mild chicken boti cubes — a favourite for kids and light eaters.', category_id: 1, price: 750, image_url: 'https://images.unsplash.com/photo-1603894584372-c0c24ba438c0?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 1, prep_time_minutes: 25, is_available: 1 },
  { id: 4, name: 'Beef Behari Boti', description: 'Tender beef boti in a smoky behari masala, finished on the grill.', category_id: 1, price: 950, image_url: 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 2, prep_time_minutes: 30, is_available: 1 },
  { id: 5, name: 'Chicken Karahi (Half)', description: 'Half kg chicken karahi with tomatoes, green chillies and fresh ginger.', category_id: 2, price: 1200, image_url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 3, prep_time_minutes: 30, is_available: 1 },
  { id: 6, name: 'Chicken Karahi (Full)', description: 'Full kg chicken karahi — the house signature, cooked in desi ghee.', category_id: 2, price: 2200, image_url: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 3, prep_time_minutes: 35, is_available: 1 },
  { id: 7, name: 'Mutton Karahi', description: 'Slow-cooked mutton karahi with a rich, spicy gravy.', category_id: 2, price: 2800, image_url: 'https://images.unsplash.com/photo-1545247181-516773cae534?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 3, prep_time_minutes: 40, is_available: 1 },
  { id: 8, name: 'Chicken Biryani', description: 'Fragrant basmati biryani with chicken, served with raita and salad.', category_id: 2, price: 450, image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 2, prep_time_minutes: 20, is_available: 1 },
  { id: 9, name: 'Beef Biryani', description: 'Spicy beef biryani layered with saffron rice and fried onions.', category_id: 2, price: 550, image_url: 'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 2, prep_time_minutes: 20, is_available: 1 },
  { id: 10, name: 'Zinger Burger', description: 'Crispy fried chicken fillet, cheese, mayo and lettuce in a soft bun.', category_id: 3, price: 550, image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 1, prep_time_minutes: 15, is_available: 1 },
  { id: 11, name: 'Chicken Shawarma', description: 'Grilled chicken shawarma wrapped in a warm tortilla with garlic sauce.', category_id: 3, price: 350, image_url: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 1, prep_time_minutes: 10, is_available: 1 },
  { id: 12, name: 'Beef Burger', description: 'Grilled beef patty with cheese, onion and house sauce.', category_id: 3, price: 650, image_url: 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 1, prep_time_minutes: 15, is_available: 1 },
  { id: 13, name: 'Chicken Broast (2 pcs)', description: 'Crispy broast with fries and a soft drink on the side.', category_id: 3, price: 650, image_url: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 1, prep_time_minutes: 20, is_available: 1 },
  { id: 14, name: 'Chicken Alfredo Pasta', description: 'Creamy white-sauce pasta with grilled chicken strips.', category_id: 3, price: 850, image_url: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 0, spicy_level: 0, prep_time_minutes: 20, is_available: 1 },
  { id: 15, name: 'Loaded Fries', description: 'Fries topped with cheese sauce, chicken chunks and jalapeños.', category_id: 3, price: 400, image_url: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 1, spicy_level: 1, prep_time_minutes: 10, is_available: 1 },
  { id: 16, name: 'Gulab Jamun (2 pcs)', description: 'Warm gulab jamun soaked in rose syrup.', category_id: 4, price: 200, image_url: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 1, spicy_level: 0, prep_time_minutes: 5, is_available: 1 },
  { id: 17, name: 'Kulfi Falooda', description: 'Traditional kulfi served over falooda noodles with basil seeds.', category_id: 4, price: 350, image_url: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 1, spicy_level: 0, prep_time_minutes: 10, is_available: 1 },
  { id: 18, name: 'Mango Lassi', description: 'Thick sweet lassi blended with fresh mangoes.', category_id: 5, price: 250, image_url: 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 1, spicy_level: 0, prep_time_minutes: 5, is_available: 1 },
  { id: 19, name: 'Mint Margarita', description: 'Chilled mint and lemon cooler — the perfect karahi companion.', category_id: 5, price: 300, image_url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 1, spicy_level: 0, prep_time_minutes: 5, is_available: 1 },
  { id: 20, name: 'Cold Drink (1.5L)', description: 'Chilled soft drink, 1.5 litre bottle.', category_id: 5, price: 220, image_url: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=600&h=400&q=80', is_veg: 1, spicy_level: 0, prep_time_minutes: 2, is_available: 1 },
]
export const OPTIONS = [
  { id: 1, menu_item_id: 8, option_type: 'size', name: 'Small', price_modifier: 0 },
  { id: 2, menu_item_id: 8, option_type: 'size', name: 'Medium', price_modifier: 100 },
  { id: 3, menu_item_id: 8, option_type: 'size', name: 'Large', price_modifier: 200 },
  { id: 4, menu_item_id: 9, option_type: 'size', name: 'Small', price_modifier: 0 },
  { id: 5, menu_item_id: 9, option_type: 'size', name: 'Medium', price_modifier: 100 },
  { id: 6, menu_item_id: 9, option_type: 'size', name: 'Large', price_modifier: 200 },
  { id: 7, menu_item_id: 10, option_type: 'size', name: 'Regular', price_modifier: 0 },
  { id: 8, menu_item_id: 10, option_type: 'size', name: 'Double Patty', price_modifier: 200 },
  { id: 9, menu_item_id: 14, option_type: 'size', name: 'Regular', price_modifier: 0 },
  { id: 10, menu_item_id: 14, option_type: 'size', name: 'Large', price_modifier: 300 },
  { id: 11, menu_item_id: 15, option_type: 'size', name: 'Regular', price_modifier: 0 },
  { id: 12, menu_item_id: 15, option_type: 'size', name: 'Large', price_modifier: 150 },
  { id: 13, menu_item_id: 18, option_type: 'size', name: 'Regular', price_modifier: 0 },
  { id: 14, menu_item_id: 18, option_type: 'size', name: 'Large', price_modifier: 100 },
  { id: 15, menu_item_id: 5, option_type: 'extra', name: 'Extra Raita', price_modifier: 50 },
  { id: 16, menu_item_id: 6, option_type: 'extra', name: 'Extra Raita', price_modifier: 50 },
  { id: 17, menu_item_id: 7, option_type: 'extra', name: 'Extra Raita', price_modifier: 50 },
  { id: 18, menu_item_id: 8, option_type: 'extra', name: 'Extra Raita', price_modifier: 50 },
  { id: 19, menu_item_id: 9, option_type: 'extra', name: 'Extra Raita', price_modifier: 50 },
  { id: 20, menu_item_id: 5, option_type: 'extra', name: 'Extra Naan', price_modifier: 60 },
  { id: 21, menu_item_id: 6, option_type: 'extra', name: 'Extra Naan', price_modifier: 60 },
  { id: 22, menu_item_id: 7, option_type: 'extra', name: 'Extra Naan', price_modifier: 60 },
  { id: 23, menu_item_id: 10, option_type: 'extra', name: 'Extra Cheese', price_modifier: 100 },
  { id: 24, menu_item_id: 12, option_type: 'extra', name: 'Extra Cheese', price_modifier: 100 },
  { id: 25, menu_item_id: 14, option_type: 'extra', name: 'Extra Cheese', price_modifier: 100 },
  { id: 26, menu_item_id: 8, option_type: 'extra', name: 'Extra Chicken', price_modifier: 150 },
  { id: 27, menu_item_id: 9, option_type: 'extra', name: 'Extra Chicken', price_modifier: 150 },
  { id: 28, menu_item_id: 14, option_type: 'extra', name: 'Extra Chicken', price_modifier: 150 },
  { id: 29, menu_item_id: 10, option_type: 'extra', name: 'Extra Drink', price_modifier: 120 },
  { id: 30, menu_item_id: 11, option_type: 'extra', name: 'Extra Drink', price_modifier: 120 },
  { id: 31, menu_item_id: 12, option_type: 'extra', name: 'Extra Drink', price_modifier: 120 },
  { id: 32, menu_item_id: 13, option_type: 'extra', name: 'Extra Drink', price_modifier: 120 },
]
export const INGREDIENTS = [
  { id: 1, name: 'Chicken', unit: 'kg', stock_qty: 50, reorder_level: 10, cost_per_unit: 650 },
  { id: 2, name: 'Beef', unit: 'kg', stock_qty: 30, reorder_level: 8, cost_per_unit: 1400 },
  { id: 3, name: 'Mutton', unit: 'kg', stock_qty: 15, reorder_level: 5, cost_per_unit: 2200 },
  { id: 4, name: 'Basmati Rice', unit: 'kg', stock_qty: 40, reorder_level: 10, cost_per_unit: 380 },
  { id: 5, name: 'Cooking Oil', unit: 'litre', stock_qty: 25, reorder_level: 5, cost_per_unit: 650 },
  { id: 6, name: 'Onion', unit: 'kg', stock_qty: 30, reorder_level: 5, cost_per_unit: 120 },
  { id: 7, name: 'Tomato', unit: 'kg', stock_qty: 25, reorder_level: 5, cost_per_unit: 150 },
  { id: 8, name: 'Green Chillies', unit: 'kg', stock_qty: 8, reorder_level: 2, cost_per_unit: 300 },
  { id: 9, name: 'Flour', unit: 'kg', stock_qty: 20, reorder_level: 5, cost_per_unit: 180 },
  { id: 10, name: 'Milk', unit: 'litre', stock_qty: 30, reorder_level: 5, cost_per_unit: 220 },
  { id: 11, name: 'Sugar', unit: 'kg', stock_qty: 15, reorder_level: 3, cost_per_unit: 180 },
  { id: 12, name: 'Spices Mix', unit: 'kg', stock_qty: 12, reorder_level: 3, cost_per_unit: 900 },
]
export const DISH_INGREDIENTS = [
  { menu_item_id: 1, ingredient_id: 1, qty_per_serving: 0.25 }, { menu_item_id: 1, ingredient_id: 12, qty_per_serving: 0.05 }, { menu_item_id: 1, ingredient_id: 5, qty_per_serving: 0.05 },
  { menu_item_id: 2, ingredient_id: 2, qty_per_serving: 0.2 }, { menu_item_id: 2, ingredient_id: 6, qty_per_serving: 0.05 }, { menu_item_id: 2, ingredient_id: 12, qty_per_serving: 0.04 },
  { menu_item_id: 3, ingredient_id: 1, qty_per_serving: 0.25 }, { menu_item_id: 3, ingredient_id: 10, qty_per_serving: 0.1 }, { menu_item_id: 3, ingredient_id: 12, qty_per_serving: 0.04 },
  { menu_item_id: 4, ingredient_id: 2, qty_per_serving: 0.25 }, { menu_item_id: 4, ingredient_id: 12, qty_per_serving: 0.06 },
  { menu_item_id: 5, ingredient_id: 1, qty_per_serving: 0.5 }, { menu_item_id: 5, ingredient_id: 7, qty_per_serving: 0.2 }, { menu_item_id: 5, ingredient_id: 5, qty_per_serving: 0.1 }, { menu_item_id: 5, ingredient_id: 8, qty_per_serving: 0.02 }, { menu_item_id: 5, ingredient_id: 12, qty_per_serving: 0.05 },
  { menu_item_id: 6, ingredient_id: 1, qty_per_serving: 1 }, { menu_item_id: 6, ingredient_id: 7, qty_per_serving: 0.4 }, { menu_item_id: 6, ingredient_id: 5, qty_per_serving: 0.15 }, { menu_item_id: 6, ingredient_id: 8, qty_per_serving: 0.03 }, { menu_item_id: 6, ingredient_id: 12, qty_per_serving: 0.08 },
  { menu_item_id: 7, ingredient_id: 3, qty_per_serving: 0.6 }, { menu_item_id: 7, ingredient_id: 7, qty_per_serving: 0.2 }, { menu_item_id: 7, ingredient_id: 5, qty_per_serving: 0.1 }, { menu_item_id: 7, ingredient_id: 12, qty_per_serving: 0.05 },
  { menu_item_id: 8, ingredient_id: 1, qty_per_serving: 0.2 }, { menu_item_id: 8, ingredient_id: 4, qty_per_serving: 0.25 }, { menu_item_id: 8, ingredient_id: 6, qty_per_serving: 0.05 }, { menu_item_id: 8, ingredient_id: 12, qty_per_serving: 0.05 }, { menu_item_id: 8, ingredient_id: 5, qty_per_serving: 0.05 },
  { menu_item_id: 9, ingredient_id: 2, qty_per_serving: 0.2 }, { menu_item_id: 9, ingredient_id: 4, qty_per_serving: 0.25 }, { menu_item_id: 9, ingredient_id: 6, qty_per_serving: 0.05 }, { menu_item_id: 9, ingredient_id: 12, qty_per_serving: 0.05 },
  { menu_item_id: 10, ingredient_id: 1, qty_per_serving: 0.15 }, { menu_item_id: 10, ingredient_id: 9, qty_per_serving: 0.1 }, { menu_item_id: 10, ingredient_id: 5, qty_per_serving: 0.05 },
  { menu_item_id: 11, ingredient_id: 1, qty_per_serving: 0.15 }, { menu_item_id: 11, ingredient_id: 9, qty_per_serving: 0.08 },
  { menu_item_id: 12, ingredient_id: 2, qty_per_serving: 0.15 }, { menu_item_id: 12, ingredient_id: 9, qty_per_serving: 0.08 },
  { menu_item_id: 13, ingredient_id: 1, qty_per_serving: 0.3 }, { menu_item_id: 13, ingredient_id: 9, qty_per_serving: 0.1 }, { menu_item_id: 13, ingredient_id: 5, qty_per_serving: 0.08 },
  { menu_item_id: 14, ingredient_id: 9, qty_per_serving: 0.15 }, { menu_item_id: 14, ingredient_id: 10, qty_per_serving: 0.15 }, { menu_item_id: 14, ingredient_id: 1, qty_per_serving: 0.1 },
  { menu_item_id: 15, ingredient_id: 5, qty_per_serving: 0.05 }, { menu_item_id: 15, ingredient_id: 12, qty_per_serving: 0.02 },
  { menu_item_id: 16, ingredient_id: 9, qty_per_serving: 0.08 }, { menu_item_id: 16, ingredient_id: 11, qty_per_serving: 0.1 }, { menu_item_id: 16, ingredient_id: 10, qty_per_serving: 0.05 },
  { menu_item_id: 17, ingredient_id: 10, qty_per_serving: 0.2 }, { menu_item_id: 17, ingredient_id: 11, qty_per_serving: 0.08 },
  { menu_item_id: 18, ingredient_id: 10, qty_per_serving: 0.25 }, { menu_item_id: 18, ingredient_id: 11, qty_per_serving: 0.05 },
  { menu_item_id: 19, ingredient_id: 11, qty_per_serving: 0.03 },
]
export const TABLES = [
  { id: 1, table_number: 1, capacity: 2, status: 'available' },
  { id: 2, table_number: 2, capacity: 2, status: 'available' },
  { id: 3, table_number: 3, capacity: 4, status: 'available' },
  { id: 4, table_number: 4, capacity: 4, status: 'available' },
  { id: 5, table_number: 5, capacity: 6, status: 'available' },
  { id: 6, table_number: 6, capacity: 8, status: 'available' },
]
export const COUPONS = [
  { id: 1, code: 'WELCOME10', discount_percent: 10, min_order: 1000, is_active: 1 },
  { id: 2, code: 'EID20', discount_percent: 20, min_order: 3000, is_active: 1 },
  { id: 3, code: 'OLD5', discount_percent: 5, min_order: 500, is_active: 0 },
]
const O = (id, order_number, user_id, order_type, table_id, status, subtotal, delivery_fee, tax, discount, total, delivery_address, payment_method, payment_status, created_at, items) =>
  ({ id, order_number, user_id, order_type, table_id, status, subtotal, delivery_fee, tax, discount, total, delivery_address, payment_method, payment_status, created_at, items })
export const ORDERS = [
  O(1, 'ORD-00001', 4, 'delivery', null, 'pending', 1150, 150, 57.5, 0, 1357.5, 'DHA Phase 5, Lahore', 'cash', 'pending', '2026-11-28T12:30:00', [{ menu_item_id: 8, quantity: 2, unit_price: 450, customization: { size: 'Small' }, line_total: 900 }, { menu_item_id: 18, quantity: 1, unit_price: 250, customization: { size: 'Regular' }, line_total: 250 }]),
  O(2, 'ORD-00002', 5, 'delivery', null, 'confirmed', 1700, 150, 85, 0, 1935, 'Johar Town, Lahore', 'jazzcash', 'pending', '2026-11-28T13:05:00', [{ menu_item_id: 5, quantity: 1, unit_price: 1250, customization: { extras: ['Extra Raita'] }, line_total: 1250 }, { menu_item_id: 8, quantity: 1, unit_price: 450, customization: { size: 'Small' }, line_total: 450 }]),
  O(3, 'ORD-00003', 6, 'pickup', null, 'preparing', 1700, 0, 85, 0, 1785, null, 'cash', 'pending', '2026-11-27T19:40:00', [{ menu_item_id: 10, quantity: 2, unit_price: 650, customization: { size: 'Regular', extras: ['Extra Cheese'] }, line_total: 1300 }, { menu_item_id: 15, quantity: 1, unit_price: 400, customization: { size: 'Regular' }, line_total: 400 }]),
  O(4, 'ORD-00004', 4, 'dine-in', 2, 'ready', 2800, 0, 140, 0, 2940, null, 'cash', 'pending', '2026-11-27T20:15:00', [{ menu_item_id: 7, quantity: 1, unit_price: 2800, customization: {}, line_total: 2800 }]),
  O(5, 'ORD-00005', 5, 'delivery', null, 'delivered', 3100, 0, 155, 0, 3255, 'Johar Town, Lahore', 'card', 'paid', '2026-11-26T18:20:00', [{ menu_item_id: 6, quantity: 1, unit_price: 2200, customization: {}, line_total: 2200 }, { menu_item_id: 8, quantity: 2, unit_price: 450, customization: { size: 'Small' }, line_total: 900 }]),
  O(6, 'ORD-00006', 6, 'pickup', null, 'completed', 920, 0, 46, 0, 966, null, 'cash', 'paid', '2026-11-26T13:10:00', [{ menu_item_id: 11, quantity: 2, unit_price: 350, customization: {}, line_total: 700 }, { menu_item_id: 20, quantity: 1, unit_price: 220, customization: {}, line_total: 220 }]),
  O(7, 'ORD-00007', 4, 'delivery', null, 'completed', 1650, 150, 74.25, 165, 1709.25, 'DHA Phase 5, Lahore', 'easypaisa', 'paid', '2026-11-25T20:05:00', [{ menu_item_id: 9, quantity: 2, unit_price: 550, customization: { size: 'Small' }, line_total: 1100 }, { menu_item_id: 10, quantity: 1, unit_price: 550, customization: { size: 'Regular' }, line_total: 550 }]),
  O(8, 'ORD-00008', 5, 'delivery', null, 'cancelled', 550, 150, 27.5, 0, 727.5, 'Johar Town, Lahore', 'cash', 'pending', '2026-11-25T12:45:00', [{ menu_item_id: 1, quantity: 1, unit_price: 550, customization: {}, line_total: 550 }]),
  O(9, 'ORD-00009', 6, 'dine-in', 4, 'completed', 2050, 0, 102.5, 0, 2152.5, null, 'card', 'paid', '2026-11-24T19:30:00', [{ menu_item_id: 2, quantity: 2, unit_price: 650, customization: {}, line_total: 1300 }, { menu_item_id: 3, quantity: 1, unit_price: 750, customization: {}, line_total: 750 }]),
  O(10, 'ORD-00010', 4, 'delivery', null, 'pending', 1800, 150, 90, 0, 2040, 'DHA Phase 5, Lahore', 'cash', 'pending', '2026-11-28T14:10:00', [{ menu_item_id: 13, quantity: 1, unit_price: 650, customization: {}, line_total: 650 }, { menu_item_id: 14, quantity: 1, unit_price: 1150, customization: { size: 'Large' }, line_total: 1150 }]),
  O(11, 'ORD-00011', 5, 'pickup', null, 'ready', 750, 0, 37.5, 0, 787.5, null, 'cash', 'pending', '2026-11-28T15:00:00', [{ menu_item_id: 16, quantity: 2, unit_price: 200, customization: {}, line_total: 400 }, { menu_item_id: 17, quantity: 1, unit_price: 350, customization: {}, line_total: 350 }]),
  O(12, 'ORD-00012', 6, 'delivery', null, 'confirmed', 1250, 150, 62.5, 0, 1462.5, 'Cantt, Lahore', 'jazzcash', 'pending', '2026-11-27T21:00:00', [{ menu_item_id: 12, quantity: 1, unit_price: 750, customization: { size: 'Regular', extras: ['Extra Cheese'] }, line_total: 750 }, { menu_item_id: 15, quantity: 1, unit_price: 500, customization: { size: 'Large' }, line_total: 500 }]),
]
export const RESERVATIONS = [
  { id: 1, user_id: 4, table_id: 3, reservation_date: '2026-11-29', time_slot: '19:00', guests: 4, status: 'confirmed', notes: 'Birthday dinner, window seat if possible', created_at: '2026-11-27T10:00:00' },
  { id: 2, user_id: 5, table_id: 1, reservation_date: '2026-11-29', time_slot: '20:00', guests: 2, status: 'pending', notes: 'Anniversary dinner', created_at: '2026-11-27T11:00:00' },
  { id: 3, user_id: 6, table_id: 5, reservation_date: '2026-11-30', time_slot: '13:00', guests: 6, status: 'confirmed', notes: 'Family lunch', created_at: '2026-11-27T12:00:00' },
  { id: 4, user_id: 4, table_id: 2, reservation_date: '2026-11-28', time_slot: '19:00', guests: 2, status: 'completed', notes: '', created_at: '2026-11-26T09:00:00' },
  { id: 5, user_id: 5, table_id: 4, reservation_date: '2026-11-27', time_slot: '18:00', guests: 4, status: 'cancelled', notes: 'Plans changed', created_at: '2026-11-25T09:00:00' },
]
export const STOCK_MOVEMENTS = [
  { id: 1, ingredient_id: 1, user_id: 1, type: 'in', quantity: 20, reason: 'Weekly chicken delivery from supplier', created_at: '2026-11-24T08:00:00' },
  { id: 2, ingredient_id: 5, user_id: 1, type: 'in', quantity: 10, reason: 'Cooking oil restock', created_at: '2026-11-24T08:15:00' },
  { id: 3, ingredient_id: 1, user_id: 2, type: 'out', quantity: 5.5, reason: 'Order consumption (ORD-00005, ORD-00006)', created_at: '2026-11-26T18:30:00' },
  { id: 4, ingredient_id: 4, user_id: 2, type: 'out', quantity: 3, reason: 'Order consumption (biryani orders)', created_at: '2026-11-26T18:30:00' },
]

export function seedState() {
  return {
    users: JSON.parse(JSON.stringify(DEMO_USERS)),
    categories: JSON.parse(JSON.stringify(CATEGORIES)),
    menu: JSON.parse(JSON.stringify(MENU)),
    options: JSON.parse(JSON.stringify(OPTIONS)),
    ingredients: JSON.parse(JSON.stringify(INGREDIENTS)),
    dishIngredients: JSON.parse(JSON.stringify(DISH_INGREDIENTS)),
    tables: JSON.parse(JSON.stringify(TABLES)),
    coupons: JSON.parse(JSON.stringify(COUPONS)),
    orders: JSON.parse(JSON.stringify(ORDERS)),
    reservations: JSON.parse(JSON.stringify(RESERVATIONS)),
    stockMovements: JSON.parse(JSON.stringify(STOCK_MOVEMENTS)),
    carts: { 4: [{ id: 'ci-seed-1', menu_item_id: 8, quantity: 1, customization: { size: 'Medium' } }, { id: 'ci-seed-2', menu_item_id: 10, quantity: 1, customization: { size: 'Regular', extras: ['Extra Cheese'] } }] },
  }
}
