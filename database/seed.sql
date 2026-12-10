-- Restaurant Management & Food Ordering System — demo seed data (PKR)
-- Run after database/schema.sql on a fresh database:
--   mysql -u root -p restaurant_db < database/seed.sql
-- Demo logins (all password Demo1234!):
--   admin@demo.pk (Admin / owner), staff@demo.pk (Staff / kitchen),
--   customer@demo.pk (Customer)
-- The password hash below is a real bcrypt hash (cost 10) of "Demo1234!",
-- generated with bcryptjs and verified with bcrypt.compare at build time.
-- Order totals in this seed follow the same rules as the app:
--   tax 5% on (subtotal - discount); delivery fee PKR 150, free over PKR 2,000;
--   coupon WELCOME10 = 10% off when subtotal >= PKR 1,000.

USE restaurant_db;

INSERT INTO users (id, name, email, password_hash, role, phone, address) VALUES
  (1, 'Restaurant Owner', 'admin@demo.pk', '$2a$10$/eH0LZ5hKb.8NcxkiEvKROE2Om/LtVKGeDVtxWIEcpoJZc0f6ju8O', 'admin', '0300-1111111', 'Main Boulevard, Lahore'),
  (2, 'Ayesha Khan', 'staff@demo.pk', '$2a$10$/eH0LZ5hKb.8NcxkiEvKROE2Om/LtVKGeDVtxWIEcpoJZc0f6ju8O', 'staff', '0300-2222222', 'Gulberg, Lahore'),
  (3, 'Bilal Ahmed', 'bilal@demo.pk', '$2a$10$/eH0LZ5hKb.8NcxkiEvKROE2Om/LtVKGeDVtxWIEcpoJZc0f6ju8O', 'staff', '0300-3333333', 'Model Town, Lahore'),
  (4, 'Ahmed Raza', 'customer@demo.pk', '$2a$10$/eH0LZ5hKb.8NcxkiEvKROE2Om/LtVKGeDVtxWIEcpoJZc0f6ju8O', 'customer', '0300-4444444', 'DHA Phase 5, Lahore'),
  (5, 'Sara Malik', 'sara@demo.pk', '$2a$10$/eH0LZ5hKb.8NcxkiEvKROE2Om/LtVKGeDVtxWIEcpoJZc0f6ju8O', 'customer', '0300-5555555', 'Johar Town, Lahore'),
  (6, 'Usman Tariq', 'usman@demo.pk', '$2a$10$/eH0LZ5hKb.8NcxkiEvKROE2Om/LtVKGeDVtxWIEcpoJZc0f6ju8O', 'customer', '0300-6666666', 'Cantt, Lahore')
ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role);

INSERT INTO categories (id, name, slug, description) VALUES
  (1, 'BBQ', 'bbq', 'Charcoal-grilled tikka, kabab and boti, served with naan and raita.'),
  (2, 'Karahi', 'karahi', 'Desi karahi and biryani, cooked fresh in the wok.'),
  (3, 'Fast Food', 'fast-food', 'Burgers, shawarma, broast, pasta and fries.'),
  (4, 'Desserts', 'desserts', 'Gulab jamun, kulfi falooda and other sweet endings.'),
  (5, 'Drinks', 'drinks', 'Lassi, mint margarita and cold drinks.')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description);

INSERT INTO menu_items (id, name, description, category_id, price, image_url, is_veg, spicy_level, prep_time_minutes, is_available) VALUES
  (1, 'Chicken Tikka', 'Charcoal-grilled chicken leg piece marinated overnight in yogurt and spices.', 1, 550.00, 'https://images.unsplash.com/photo-1599487488170-440de736dd63?auto=format&fit=crop&w=600&h=400&q=80', 0, 2, 25, 1),
  (2, 'Seekh Kabab (4 pcs)', 'Juicy beef seekh kababs grilled over charcoal, served with onions and chutney.', 1, 650.00, 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?auto=format&fit=crop&w=600&h=400&q=80', 0, 2, 20, 1),
  (3, 'Malai Boti', 'Creamy, mild chicken boti cubes — a favourite for kids and light eaters.', 1, 750.00, 'https://images.unsplash.com/photo-1603894584372-c0c24ba438c0?auto=format&fit=crop&w=600&h=400&q=80', 0, 1, 25, 1),
  (4, 'Beef Behari Boti', 'Tender beef boti in a smoky behari masala, finished on the grill.', 1, 950.00, 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=600&h=400&q=80', 0, 2, 30, 1),
  (5, 'Chicken Karahi (Half)', 'Half kg chicken karahi with tomatoes, green chillies and fresh ginger.', 2, 1200.00, 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&h=400&q=80', 0, 3, 30, 1),
  (6, 'Chicken Karahi (Full)', 'Full kg chicken karahi — the house signature, cooked in desi ghee.', 2, 2200.00, 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=600&h=400&q=80', 0, 3, 35, 1),
  (7, 'Mutton Karahi', 'Slow-cooked mutton karahi with a rich, spicy gravy.', 2, 2800.00, 'https://images.unsplash.com/photo-1545247181-516773cae534?auto=format&fit=crop&w=600&h=400&q=80', 0, 3, 40, 1),
  (8, 'Chicken Biryani', 'Fragrant basmati biryani with chicken, served with raita and salad.', 2, 450.00, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&h=400&q=80', 0, 2, 20, 1),
  (9, 'Beef Biryani', 'Spicy beef biryani layered with saffron rice and fried onions.', 2, 550.00, 'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?auto=format&fit=crop&w=600&h=400&q=80', 0, 2, 20, 1),
  (10, 'Zinger Burger', 'Crispy fried chicken fillet, cheese, mayo and lettuce in a soft bun.', 3, 550.00, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&h=400&q=80', 0, 1, 15, 1),
  (11, 'Chicken Shawarma', 'Grilled chicken shawarma wrapped in a warm tortilla with garlic sauce.', 3, 350.00, 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=600&h=400&q=80', 0, 1, 10, 1),
  (12, 'Beef Burger', 'Grilled beef patty with cheese, onion and house sauce.', 3, 650.00, 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=600&h=400&q=80', 0, 1, 15, 1),
  (13, 'Chicken Broast (2 pcs)', 'Crispy broast with fries and a soft drink on the side.', 3, 650.00, 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?auto=format&fit=crop&w=600&h=400&q=80', 0, 1, 20, 1),
  (14, 'Chicken Alfredo Pasta', 'Creamy white-sauce pasta with grilled chicken strips.', 3, 850.00, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=600&h=400&q=80', 0, 0, 20, 1),
  (15, 'Loaded Fries', 'Fries topped with cheese sauce, chicken chunks and jalapeños.', 3, 400.00, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&h=400&q=80', 1, 1, 10, 1),
  (16, 'Gulab Jamun (2 pcs)', 'Warm gulab jamun soaked in rose syrup.', 4, 200.00, 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=600&h=400&q=80', 1, 0, 5, 1),
  (17, 'Kulfi Falooda', 'Traditional kulfi served over falooda noodles with basil seeds.', 4, 350.00, 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=600&h=400&q=80', 1, 0, 10, 1),
  (18, 'Mango Lassi', 'Thick sweet lassi blended with fresh mangoes.', 5, 250.00, 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=600&h=400&q=80', 1, 0, 5, 1),
  (19, 'Mint Margarita', 'Chilled mint and lemon cooler — the perfect karahi companion.', 5, 300.00, 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&h=400&q=80', 1, 0, 5, 1),
  (20, 'Cold Drink (1.5L)', 'Chilled soft drink, 1.5 litre bottle.', 5, 220.00, 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=600&h=400&q=80', 1, 0, 2, 1)
ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price);

-- Size options (price modifiers) and extras (add-ons)
INSERT INTO dish_options (id, menu_item_id, option_type, name, price_modifier) VALUES
  (1, 8, 'size', 'Small', 0.00), (2, 8, 'size', 'Medium', 100.00), (3, 8, 'size', 'Large', 200.00),
  (4, 9, 'size', 'Small', 0.00), (5, 9, 'size', 'Medium', 100.00), (6, 9, 'size', 'Large', 200.00),
  (7, 10, 'size', 'Regular', 0.00), (8, 10, 'size', 'Double Patty', 200.00),
  (9, 14, 'size', 'Regular', 0.00), (10, 14, 'size', 'Large', 300.00),
  (11, 15, 'size', 'Regular', 0.00), (12, 15, 'size', 'Large', 150.00),
  (13, 18, 'size', 'Regular', 0.00), (14, 18, 'size', 'Large', 100.00),
  (15, 5, 'extra', 'Extra Raita', 50.00), (16, 6, 'extra', 'Extra Raita', 50.00), (17, 7, 'extra', 'Extra Raita', 50.00),
  (18, 8, 'extra', 'Extra Raita', 50.00), (19, 9, 'extra', 'Extra Raita', 50.00),
  (20, 5, 'extra', 'Extra Naan', 60.00), (21, 6, 'extra', 'Extra Naan', 60.00), (22, 7, 'extra', 'Extra Naan', 60.00),
  (23, 10, 'extra', 'Extra Cheese', 100.00), (24, 12, 'extra', 'Extra Cheese', 100.00), (25, 14, 'extra', 'Extra Cheese', 100.00),
  (26, 8, 'extra', 'Extra Chicken', 150.00), (27, 9, 'extra', 'Extra Chicken', 150.00), (28, 14, 'extra', 'Extra Chicken', 150.00),
  (29, 10, 'extra', 'Extra Drink', 120.00), (30, 11, 'extra', 'Extra Drink', 120.00), (31, 12, 'extra', 'Extra Drink', 120.00), (32, 13, 'extra', 'Extra Drink', 120.00)
ON DUPLICATE KEY UPDATE name = VALUES(name), price_modifier = VALUES(price_modifier);

INSERT INTO ingredients (id, name, unit, stock_qty, reorder_level, cost_per_unit) VALUES
  (1, 'Chicken', 'kg', 50.00, 10.00, 650.00),
  (2, 'Beef', 'kg', 30.00, 8.00, 1400.00),
  (3, 'Mutton', 'kg', 15.00, 5.00, 2200.00),
  (4, 'Basmati Rice', 'kg', 40.00, 10.00, 380.00),
  (5, 'Cooking Oil', 'litre', 25.00, 5.00, 650.00),
  (6, 'Onion', 'kg', 30.00, 5.00, 120.00),
  (7, 'Tomato', 'kg', 25.00, 5.00, 150.00),
  (8, 'Green Chillies', 'kg', 8.00, 2.00, 300.00),
  (9, 'Flour', 'kg', 20.00, 5.00, 180.00),
  (10, 'Milk', 'litre', 30.00, 5.00, 220.00),
  (11, 'Sugar', 'kg', 15.00, 3.00, 180.00),
  (12, 'Spices Mix', 'kg', 12.00, 3.00, 900.00)
ON DUPLICATE KEY UPDATE stock_qty = VALUES(stock_qty), reorder_level = VALUES(reorder_level);

-- Recipes: qty of each ingredient consumed per serving (order placement decrements stock)
INSERT INTO dish_ingredients (menu_item_id, ingredient_id, qty_per_serving) VALUES
  (1, 1, 0.25), (1, 12, 0.05), (1, 5, 0.05),
  (2, 2, 0.20), (2, 6, 0.05), (2, 12, 0.04),
  (3, 1, 0.25), (3, 10, 0.10), (3, 12, 0.04),
  (4, 2, 0.25), (4, 12, 0.06),
  (5, 1, 0.50), (5, 7, 0.20), (5, 5, 0.10), (5, 8, 0.02), (5, 12, 0.05),
  (6, 1, 1.00), (6, 7, 0.40), (6, 5, 0.15), (6, 8, 0.03), (6, 12, 0.08),
  (7, 3, 0.60), (7, 7, 0.20), (7, 5, 0.10), (7, 12, 0.05),
  (8, 1, 0.20), (8, 4, 0.25), (8, 6, 0.05), (8, 12, 0.05), (8, 5, 0.05),
  (9, 2, 0.20), (9, 4, 0.25), (9, 6, 0.05), (9, 12, 0.05),
  (10, 1, 0.15), (10, 9, 0.10), (10, 5, 0.05),
  (11, 1, 0.15), (11, 9, 0.08),
  (12, 2, 0.15), (12, 9, 0.08),
  (13, 1, 0.30), (13, 9, 0.10), (13, 5, 0.08),
  (14, 9, 0.15), (14, 10, 0.15), (14, 1, 0.10),
  (15, 5, 0.05), (15, 12, 0.02),
  (16, 9, 0.08), (16, 11, 0.10), (16, 10, 0.05),
  (17, 10, 0.20), (17, 11, 0.08),
  (18, 10, 0.25), (18, 11, 0.05),
  (19, 11, 0.03)
ON DUPLICATE KEY UPDATE qty_per_serving = VALUES(qty_per_serving);

INSERT INTO restaurant_tables (id, table_number, capacity, status) VALUES
  (1, 1, 2, 'available'), (2, 2, 2, 'available'), (3, 3, 4, 'available'),
  (4, 4, 4, 'available'), (5, 5, 6, 'available'), (6, 6, 8, 'available')
ON DUPLICATE KEY UPDATE capacity = VALUES(capacity), status = VALUES(status);

INSERT INTO coupons (id, code, discount_percent, min_order, is_active) VALUES
  (1, 'WELCOME10', 10.00, 1000.00, 1),
  (2, 'EID20', 20.00, 3000.00, 1),
  (3, 'OLD5', 5.00, 500.00, 0)
ON DUPLICATE KEY UPDATE discount_percent = VALUES(discount_percent), min_order = VALUES(min_order), is_active = VALUES(is_active);

-- Orders (totals verified against computeOrderTotals in backend/src/utils/calculations.js)
INSERT INTO orders (id, order_number, user_id, order_type, table_id, status, subtotal, delivery_fee, tax, discount, total, delivery_address, payment_method, payment_status, created_at) VALUES
  (1, 'ORD-00001', 4, 'delivery', NULL, 'pending', 1150.00, 150.00, 57.50, 0.00, 1357.50, 'DHA Phase 5, Lahore', 'cash', 'pending', '2026-11-28 12:30:00'),
  (2, 'ORD-00002', 5, 'delivery', NULL, 'confirmed', 1700.00, 150.00, 85.00, 0.00, 1935.00, 'Johar Town, Lahore', 'jazzcash', 'pending', '2026-11-28 13:05:00'),
  (3, 'ORD-00003', 6, 'pickup', NULL, 'preparing', 1700.00, 0.00, 85.00, 0.00, 1785.00, NULL, 'cash', 'pending', '2026-11-27 19:40:00'),
  (4, 'ORD-00004', 4, 'dine-in', 2, 'ready', 2800.00, 0.00, 140.00, 0.00, 2940.00, NULL, 'cash', 'pending', '2026-11-27 20:15:00'),
  (5, 'ORD-00005', 5, 'delivery', NULL, 'delivered', 3100.00, 0.00, 155.00, 0.00, 3255.00, 'Johar Town, Lahore', 'card', 'paid', '2026-11-26 18:20:00'),
  (6, 'ORD-00006', 6, 'pickup', NULL, 'completed', 920.00, 0.00, 46.00, 0.00, 966.00, NULL, 'cash', 'paid', '2026-11-26 13:10:00'),
  (7, 'ORD-00007', 4, 'delivery', NULL, 'completed', 1650.00, 150.00, 74.25, 165.00, 1709.25, 'DHA Phase 5, Lahore', 'easypaisa', 'paid', '2026-11-25 20:05:00'),
  (8, 'ORD-00008', 5, 'delivery', NULL, 'cancelled', 550.00, 150.00, 27.50, 0.00, 727.50, 'Johar Town, Lahore', 'cash', 'pending', '2026-11-25 12:45:00'),
  (9, 'ORD-00009', 6, 'dine-in', 4, 'completed', 2050.00, 0.00, 102.50, 0.00, 2152.50, NULL, 'card', 'paid', '2026-11-24 19:30:00'),
  (10, 'ORD-00010', 4, 'delivery', NULL, 'pending', 1800.00, 150.00, 90.00, 0.00, 2040.00, 'DHA Phase 5, Lahore', 'cash', 'pending', '2026-11-28 14:10:00'),
  (11, 'ORD-00011', 5, 'pickup', NULL, 'ready', 750.00, 0.00, 37.50, 0.00, 787.50, NULL, 'cash', 'pending', '2026-11-28 15:00:00'),
  (12, 'ORD-00012', 6, 'delivery', NULL, 'confirmed', 1250.00, 150.00, 62.50, 0.00, 1462.50, 'Cantt, Lahore', 'jazzcash', 'pending', '2026-11-27 21:00:00')
ON DUPLICATE KEY UPDATE status = VALUES(status), total = VALUES(total);

INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, customization, line_total) VALUES
  (1, 8, 2, 450.00, '{"size":"Small"}', 900.00), (1, 18, 1, 250.00, '{"size":"Regular"}', 250.00),
  (2, 5, 1, 1250.00, '{"extras":["Extra Raita"]}', 1250.00), (2, 8, 1, 450.00, '{"size":"Small"}', 450.00),
  (3, 10, 2, 650.00, '{"size":"Regular","extras":["Extra Cheese"]}', 1300.00), (3, 15, 1, 400.00, '{"size":"Regular"}', 400.00),
  (4, 7, 1, 2800.00, '{}', 2800.00),
  (5, 6, 1, 2200.00, '{}', 2200.00), (5, 8, 2, 450.00, '{"size":"Small"}', 900.00),
  (6, 11, 2, 350.00, '{}', 700.00), (6, 20, 1, 220.00, '{}', 220.00),
  (7, 9, 2, 550.00, '{"size":"Small"}', 1100.00), (7, 10, 1, 550.00, '{"size":"Regular"}', 550.00),
  (8, 1, 1, 550.00, '{}', 550.00),
  (9, 2, 2, 650.00, '{}', 1300.00), (9, 3, 1, 750.00, '{}', 750.00),
  (10, 13, 1, 650.00, '{}', 650.00), (10, 14, 1, 1150.00, '{"size":"Large"}', 1150.00),
  (11, 16, 2, 200.00, '{}', 400.00), (11, 17, 1, 350.00, '{}', 350.00),
  (12, 12, 1, 750.00, '{"size":"Regular","extras":["Extra Cheese"]}', 750.00), (12, 15, 1, 500.00, '{"size":"Large"}', 500.00);

INSERT INTO reservations (id, user_id, table_id, reservation_date, time_slot, guests, status, notes) VALUES
  (1, 4, 3, '2026-11-29', '19:00:00', 4, 'confirmed', 'Birthday dinner, window seat if possible'),
  (2, 5, 1, '2026-11-29', '20:00:00', 2, 'pending', 'Anniversary dinner'),
  (3, 6, 5, '2026-11-30', '13:00:00', 6, 'confirmed', 'Family lunch'),
  (4, 4, 2, '2026-11-28', '19:00:00', 2, 'completed', NULL),
  (5, 5, 4, '2026-11-27', '18:00:00', 4, 'cancelled', 'Plans changed')
ON DUPLICATE KEY UPDATE status = VALUES(status);

INSERT INTO cart_items (user_id, menu_item_id, quantity, customization) VALUES
  (4, 8, 1, '{"size":"Medium"}'),
  (4, 10, 1, '{"size":"Regular","extras":["Extra Cheese"]}')
ON DUPLICATE KEY UPDATE quantity = VALUES(quantity);

INSERT INTO stock_movements (ingredient_id, user_id, type, quantity, reason) VALUES
  (1, 1, 'in', 20.00, 'Weekly chicken delivery from supplier'),
  (5, 1, 'in', 10.00, 'Cooking oil restock'),
  (1, 2, 'out', 5.50, 'Order consumption (ORD-00005, ORD-00006)'),
  (4, 2, 'out', 3.00, 'Order consumption (biryani orders)')
ON DUPLICATE KEY UPDATE reason = VALUES(reason);
