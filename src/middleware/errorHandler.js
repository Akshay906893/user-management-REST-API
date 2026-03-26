/**
 * Central error handler — must be registered last in Express.
 */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  console.error("[ERROR]", err);

  // SQLite unique-constraint violation
  if (err.code === "SQLITE_CONSTRAINT_UNIQUE" || (err.message && err.message.includes("UNIQUE constraint failed"))) {
    return res.status(409).json({
      success: false,
      message: "A user with that email already exists.",
    });
  }

  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
}

/**
 * 404 handler — register before errorHandler, after all routes.
 */
function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

module.exports = { errorHandler, notFound };
