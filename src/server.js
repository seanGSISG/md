/**
 * Server Entry Point
 *
 * This is the main entry point for the MarkdownBin application.
 * It handles:
 * - Environment configuration loading
 * - Database initialization
 * - HTTP server startup
 * - Expiration cleanup service
 * - Graceful shutdown handling
 *
 * Usage:
 *   node src/server.js
 *   npm start
 *   npm run dev (with nodemon)
 *
 * @module server
 */

require('dotenv').config();

const http = require('http');
const app = require('./app');
const logger = require('./config/logger');
const db = require('./config/database');
const expirationService = require('./services/expirationService');

// ============================================================================
// Configuration
// ============================================================================

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const NODE_ENV = process.env.NODE_ENV || 'development';

// ============================================================================
// Server Creation
// ============================================================================

/**
 * Create HTTP server
 *
 * Creates an HTTP server instance using the Express app.
 * The server is created separately to allow for graceful shutdown handling.
 */
const server = http.createServer(app);

// ============================================================================
// Server Startup
// ============================================================================

/**
 * Start the server
 *
 * Initializes the database, starts the expiration cleanup service,
 * and begins listening for HTTP requests.
 */
function startServer() {
  try {
    // Initialize database
    logger.info('Initializing database...');
    db.initialize();
    logger.info('Database initialized successfully');

    // Start expiration cleanup service
    logger.info('Starting expiration cleanup service...');
    expirationService.start();
    logger.info('Expiration cleanup service started');

    // Start HTTP server
    server.listen(PORT, HOST, () => {
      logger.info(`Server started successfully`, {
        port: PORT,
        host: HOST,
        environment: NODE_ENV,
        nodeVersion: process.version,
        pid: process.pid,
      });

      if (NODE_ENV === 'development') {
        logger.info(`Application available at: http://localhost:${PORT}`);
      }
    });
  } catch (error) {
    logger.error('Failed to start server:', {
      message: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
}

// ============================================================================
// Graceful Shutdown
// ============================================================================

/**
 * Graceful shutdown handler
 *
 * Handles termination signals (SIGTERM, SIGINT) to perform a graceful shutdown.
 * This ensures that:
 * - Active requests are completed
 * - Database connections are closed
 * - Cleanup services are stopped
 * - Resources are released properly
 *
 * @param {string} signal - The signal that triggered the shutdown
 */
function gracefulShutdown(signal) {
  logger.info(`${signal} signal received: starting graceful shutdown`);

  // Stop accepting new connections
  server.close((err) => {
    if (err) {
      logger.error('Error during server shutdown:', {
        message: err.message,
        stack: err.stack,
      });
      process.exit(1);
    }

    logger.info('HTTP server closed');

    try {
      // Stop expiration cleanup service
      logger.info('Stopping expiration cleanup service...');
      expirationService.stop();
      logger.info('Expiration cleanup service stopped');

      // Close database connection
      logger.info('Closing database connection...');
      db.close();
      logger.info('Database connection closed');

      logger.info('Graceful shutdown completed successfully');
      process.exit(0);
    } catch (error) {
      logger.error('Error during cleanup:', {
        message: error.message,
        stack: error.stack,
      });
      process.exit(1);
    }
  });

  // Force shutdown after 10 seconds if graceful shutdown fails
  setTimeout(() => {
    logger.error('Graceful shutdown timeout - forcing exit');
    process.exit(1);
  }, 10000);
}

// ============================================================================
// Signal Handlers
// ============================================================================

/**
 * SIGTERM handler
 *
 * Sent by process managers (PM2, Docker, Kubernetes) to request graceful shutdown.
 */
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

/**
 * SIGINT handler
 *
 * Sent by Ctrl+C in terminal to request graceful shutdown.
 */
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

/**
 * Unhandled rejection handler
 *
 * Catches unhandled promise rejections to prevent silent failures.
 * Logs the error but doesn't exit (Winston logger handles this).
 */
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Promise Rejection:', {
    reason: reason instanceof Error ? reason.stack : reason,
    promise,
  });
});

/**
 * Uncaught exception handler
 *
 * Catches uncaught exceptions as a last resort.
 * Logs the error and exits (Winston logger handles this).
 */
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', {
    message: error.message,
    stack: error.stack,
  });
  process.exit(1);
});

// ============================================================================
// Error Handlers for Server
// ============================================================================

/**
 * Server error handler
 *
 * Handles errors from the HTTP server itself (e.g., port already in use).
 */
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    logger.error(`Port ${PORT} is already in use`);
  } else if (error.code === 'EACCES') {
    logger.error(`Port ${PORT} requires elevated privileges`);
  } else {
    logger.error('Server error:', {
      message: error.message,
      code: error.code,
      stack: error.stack,
    });
  }
  process.exit(1);
});

// ============================================================================
// Start Application
// ============================================================================

/**
 * Bootstrap the application
 *
 * This is the main entry point that starts everything.
 */
startServer();

// ============================================================================
// Export Server (for testing)
// ============================================================================

module.exports = server;
