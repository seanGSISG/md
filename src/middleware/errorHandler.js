const logger = require('../config/logger');

/**
 * 404 Not Found handler
 * This middleware is executed when no routes match the request
 */
function notFoundHandler(req, res, next) {
  const error = new Error('Not Found');
  error.status = 404;
  next(error);
}

/**
 * Global error handler
 * This middleware handles all errors passed via next(error)
 */
function errorHandler(err, req, res, next) {
  // Set status code
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  // Log error
  if (status >= 500) {
    logger.error('Server error:', {
      message: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      ip: req.ip,
    });
  } else if (status >= 400) {
    logger.warn('Client error:', {
      message: err.message,
      status,
      url: req.url,
      method: req.method,
      ip: req.ip,
    });
  }

  // Handle API requests (JSON response)
  if (req.xhr || req.headers.accept?.includes('application/json')) {
    return res.status(status).json({
      error: message,
      status,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
  }

  // Render error page
  res.status(status).render('error', {
    status,
    message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : null,
    body: '', // Required for layout
  });
}

/**
 * Async error wrapper
 * Wraps async route handlers to catch rejected promises
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Validation error handler
 * Handles validation errors from express-validator
 */
function validationErrorHandler(errors) {
  const error = new Error('Validation failed');
  error.status = 400;
  error.errors = errors.array();
  return error;
}

module.exports = {
  notFoundHandler,
  errorHandler,
  asyncHandler,
  validationErrorHandler,
};
