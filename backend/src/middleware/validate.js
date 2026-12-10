const { body, param, query, validationResult } = require('express-validator');
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array().map((e) => ({ field: e.path, message: e.msg })) });
  }
  return next();
}
const idParam = (name = 'id') => [param(name).isInt({ min: 1 }).withMessage(`${name} must be a positive integer`)];
const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['customer']).withMessage('Public registration is customer-only'),
  body('phone').optional().isLength({ max: 20 }),
  body('address').optional().isLength({ max: 255 }),
];
const loginValidation = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];
const categoryValidation = [
  body('name').trim().notEmpty().withMessage('Category name is required').isLength({ max: 100 }),
  body('slug').optional().trim().isLength({ max: 100 }),
  body('description').optional().isLength({ max: 500 }),
];
const categoryUpdateValidation = [
  body('name').optional().trim().notEmpty().withMessage('Category name cannot be empty').isLength({ max: 100 }),
  body('slug').optional().trim().isLength({ max: 100 }),
  body('description').optional().isLength({ max: 500 }),
];
const menuItemValidation = [
  body('name').trim().notEmpty().withMessage('Dish name is required').isLength({ max: 150 }),
  body('description').optional().isLength({ max: 1000 }),
  body('category_id').isInt({ min: 1 }).withMessage('category_id must be a positive integer'),
  body('price').isFloat({ gt: 0 }).withMessage('Price must be greater than 0'),
  body('image_url').optional({ nullable: true }).isLength({ max: 500 }),
  body('is_veg').optional().isBoolean().withMessage('is_veg must be boolean'),
  body('spicy_level').optional().isInt({ min: 0, max: 3 }).withMessage('spicy_level must be 0-3'),
  body('prep_time_minutes').optional().isInt({ min: 1, max: 300 }),
  body('is_available').optional().isBoolean(),
];
const menuItemUpdateValidation = [
  body('name').optional().trim().notEmpty().withMessage('Dish name cannot be empty').isLength({ max: 150 }),
  body('description').optional().isLength({ max: 1000 }),
  body('category_id').optional().isInt({ min: 1 }),
  body('price').optional().isFloat({ gt: 0 }),
  body('image_url').optional({ nullable: true }).isLength({ max: 500 }),
  body('is_veg').optional().isBoolean(),
  body('spicy_level').optional().isInt({ min: 0, max: 3 }),
  body('prep_time_minutes').optional().isInt({ min: 1, max: 300 }),
  body('is_available').optional().isBoolean(),
];
const cartValidation = [
  body('menu_item_id').isInt({ min: 1 }).withMessage('menu_item_id must be a positive integer'),
  body('quantity').isInt({ min: 1, max: 50 }).withMessage('quantity must be 1-50'),
  body('customization').optional().isLength({ max: 1000 }),
];
const orderValidation = [
  body('order_type').isIn(['delivery', 'pickup', 'dine-in']).withMessage('order_type must be delivery, pickup or dine-in'),
  body('items').isArray({ min: 1 }).withMessage('items must be a non-empty array'),
  body('items.*.menu_item_id').isInt({ min: 1 }),
  body('items.*.quantity').isInt({ min: 1, max: 50 }),
  body('items.*.customization').optional().isLength({ max: 1000 }),
  body('delivery_address').optional({ nullable: true }).isLength({ max: 255 }),
  body('table_id').optional({ nullable: true }).isInt({ min: 1 }),
  body('coupon_code').optional({ nullable: true }).isLength({ max: 50 }),
  body('payment_method').optional().isIn(['cash', 'card', 'wallet', 'jazzcash', 'easypaisa']),
];
const orderStatusValidation = [body('status').isIn(['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'completed', 'cancelled']).withMessage('Invalid status')];
const reservationValidation = [
  body('table_id').isInt({ min: 1 }).withMessage('table_id must be a positive integer'),
  body('reservation_date').isISO8601().withMessage('reservation_date must be a valid date (YYYY-MM-DD)'),
  body('time_slot').matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).withMessage('time_slot must be HH:MM'),
  body('guests').isInt({ min: 1, max: 20 }).withMessage('guests must be 1-20'),
  body('notes').optional().isLength({ max: 500 }),
];
const tableValidation = [
  body('table_number').isInt({ min: 1 }).withMessage('table_number must be a positive integer'),
  body('capacity').isInt({ min: 1, max: 20 }).withMessage('capacity must be 1-20'),
  body('status').optional().isIn(['available', 'occupied', 'reserved']),
];
const ingredientValidation = [
  body('name').trim().notEmpty().withMessage('Ingredient name is required').isLength({ max: 100 }),
  body('unit').trim().notEmpty().withMessage('Unit is required').isLength({ max: 20 }),
  body('stock_qty').optional().isFloat({ min: 0 }),
  body('reorder_level').optional().isFloat({ min: 0 }),
  body('cost_per_unit').optional().isFloat({ min: 0 }),
];
const stockMovementValidation = [
  body('type').isIn(['in', 'out', 'adjustment']).withMessage('type must be in, out or adjustment'),
  body('quantity').isFloat({ gt: 0 }).withMessage('quantity must be greater than 0'),
  body('reason').optional().isLength({ max: 255 }),
];
const staffValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['staff', 'admin']).withMessage('role must be staff or admin'),
  body('phone').optional().isLength({ max: 20 }),
];
const paginationValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be 1-100'),
];
module.exports = { handleValidationErrors, idParam, registerValidation, loginValidation, categoryValidation, categoryUpdateValidation, menuItemValidation, menuItemUpdateValidation, cartValidation, orderValidation, orderStatusValidation, reservationValidation, tableValidation, ingredientValidation, stockMovementValidation, staffValidation, paginationValidation };
