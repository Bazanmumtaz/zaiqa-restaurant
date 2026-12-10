const jwt = require('jsonwebtoken');
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const parts = header.split(' ');
  const token = parts.length === 2 && parts[0] === 'Bearer' ? parts[1] : null;
  if (!token) return res.status(401).json({ success: false, message: 'Authentication required: missing token' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'change-me-in-production');
    req.user = { id: decoded.id, email: decoded.email, role: decoded.role };
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
}
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required: missing token' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ success: false, message: 'Forbidden: insufficient role' });
    return next();
  };
}
module.exports = auth;
module.exports.requireRole = requireRole;
