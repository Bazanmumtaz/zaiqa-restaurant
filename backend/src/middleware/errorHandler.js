function errorHandler(err, req, res, next) {
  const _next = next;
  console.error(err);
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal server error';
  const safeMessage = status >= 500 ? 'Internal server error' : message;
  res.status(status).json({ success: false, message: safeMessage });
}
function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}
module.exports = { errorHandler, notFound };
