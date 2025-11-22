/**
 * Route Aggregator
 *
 * Central aggregation point for all application routes.
 * Imports and registers route modules with the Express app.
 *
 * Route Structure:
 * - Paste routes (./paste.js) - All paste-related CRUD operations
 *
 * @module routes/index
 */

const pasteRoutes = require('./paste');

/**
 * Register all application routes
 *
 * This function is called by app.js to mount all route modules.
 * Routes are mounted at the root path (/), allowing paste.js to define
 * sub-routes like /paste, /paste/:id, etc.
 *
 * @param {Object} app - Express application instance
 * @returns {void}
 *
 * @example
 * const app = require('express')();
 * const registerRoutes = require('./routes');
 * registerRoutes(app);
 */
function registerRoutes(app) {
  // Mount paste routes at root
  // This allows paste.js routes like GET / and POST /paste to work correctly
  app.use('/', pasteRoutes);
}

module.exports = registerRoutes;
