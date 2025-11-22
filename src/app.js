/**
 * Express Application Configuration
 *
 * This module sets up and configures the Express application with all necessary
 * middleware, security headers, view engine, and routes.
 *
 * Middleware Stack (in order):
 * 1. Helmet - Security headers
 * 2. Compression - Response compression
 * 3. Morgan/Winston - HTTP logging
 * 4. Express built-ins - Body parsing, static files
 * 5. Rate limiting - General and route-specific
 * 6. Routes - Application routes
 * 7. Error handlers - 404 and global error handler
 *
 * @module app
 */

const express = require('express');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const logger = require('./config/logger');
const { generalLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const registerRoutes = require('./routes');

// Create Express application
const app = express();

// ============================================================================
// Security Middleware
// ============================================================================

/**
 * Helmet - Security headers
 *
 * Configures various security headers to protect against common web vulnerabilities.
 * Content Security Policy is configured to allow inline scripts and styles
 * required for marked.js and highlight.js to work properly.
 */
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"], // Required for marked.js
        styleSrc: ["'self'", "'unsafe-inline'"], // Required for Pico.css and custom styles
        imgSrc: ["'self'", 'data:', 'https:'], // Allow images from HTTPS sources
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    crossOriginEmbedderPolicy: false, // Allow embedding content
  })
);

// ============================================================================
// Performance Middleware
// ============================================================================

/**
 * Compression - Gzip response compression
 *
 * Compresses response bodies for faster transmission.
 * Significantly reduces bandwidth usage for text-heavy content like Markdown.
 */
app.use(compression());

// ============================================================================
// Logging Middleware
// ============================================================================

/**
 * Morgan + Winston HTTP logging
 *
 * Logs all HTTP requests with detailed information.
 * Uses Winston as the underlying logger for consistent log formatting.
 */
app.use(logger.httpLogger);

// ============================================================================
// View Engine Configuration
// ============================================================================

/**
 * EJS Template Engine
 *
 * Configures EJS as the view engine for server-side rendering.
 * Templates are located in the views/ directory.
 */
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));

// ============================================================================
// Body Parsing Middleware
// ============================================================================

/**
 * Body parsers
 *
 * Parses incoming request bodies in various formats.
 * - JSON payloads (API requests)
 * - URL-encoded forms (traditional form submissions)
 *
 * Limits are set to prevent DoS attacks via large payloads.
 */
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// ============================================================================
// Static File Serving
// ============================================================================

/**
 * Static files
 *
 * Serves static assets (CSS, JavaScript, images) from the public/ directory.
 * Files are cached for 1 day in production for better performance.
 */
const staticOptions = {
  maxAge: process.env.NODE_ENV === 'production' ? '1d' : '0',
  etag: true,
  lastModified: true,
};
app.use(express.static(path.join(__dirname, '..', 'public'), staticOptions));

// ============================================================================
// Rate Limiting
// ============================================================================

/**
 * General rate limiter
 *
 * Applies to all routes to prevent abuse and DoS attacks.
 * More lenient than route-specific limiters to allow normal usage.
 */
app.use(generalLimiter);

// ============================================================================
// Template Locals
// ============================================================================

/**
 * Global template variables
 *
 * Makes certain variables available to all templates.
 * Useful for maintaining consistent data across views.
 */
app.use((req, res, next) => {
  // Make these available in all templates
  res.locals.body = ''; // Default body content for layout
  res.locals.title = 'MarkdownBin'; // Default title
  res.locals.error = null; // Flash error message
  res.locals.success = null; // Flash success message
  res.locals.info = null; // Flash info message
  next();
});

// ============================================================================
// Health Check Endpoint
// ============================================================================

/**
 * Health check endpoint
 *
 * Simple endpoint for monitoring and load balancer health checks.
 * Returns 200 OK if the application is running.
 */
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ============================================================================
// Application Routes
// ============================================================================

/**
 * Register all application routes
 *
 * Routes are defined in the routes/ directory and registered here.
 * This includes all paste CRUD operations and other application endpoints.
 */
registerRoutes(app);

// ============================================================================
// Error Handling
// ============================================================================

/**
 * 404 Not Found handler
 *
 * Catches all requests that don't match any defined routes.
 * Must be placed after all other routes.
 */
app.use(notFoundHandler);

/**
 * Global error handler
 *
 * Catches all errors from routes and middleware.
 * Logs errors and sends appropriate responses.
 * Must be the last middleware (4 parameters required).
 */
app.use(errorHandler);

// ============================================================================
// Export Application
// ============================================================================

module.exports = app;
