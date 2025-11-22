/**
 * Expiration Service
 *
 * This module provides background cleanup functionality for expired pastes.
 * It periodically scans the database for pastes with expired timestamps
 * and removes them to prevent database bloat.
 *
 * Key Features:
 * - Periodic background cleanup (default: every 5 minutes)
 * - Configurable cleanup interval via environment variable
 * - Manual cleanup trigger for testing/administrative purposes
 * - Graceful start/stop with error handling
 * - Activity logging for monitoring
 *
 * Usage:
 *   const expirationService = require('./services/expirationService');
 *   expirationService.startExpirationCleanup(); // Start background job
 *   expirationService.stopExpirationCleanup();  // Stop background job
 *   expirationService.cleanupExpiredPastes();   // Manual cleanup
 */

const db = require('../config/database');

// Configuration
const CLEANUP_INTERVAL = parseInt(process.env.CLEANUP_INTERVAL) || 300000; // 5 minutes default

// Module-level state to track the cleanup interval
let cleanupIntervalId = null;

/**
 * Cleanup Expired Pastes
 *
 * Removes all pastes from the database where the expiration timestamp
 * has passed. This is the core cleanup function that can be called
 * manually or automatically by the background job.
 *
 * Algorithm:
 * 1. Get current timestamp
 * 2. Execute DELETE query for expired pastes
 * 3. Log number of pastes deleted
 * 4. Return cleanup statistics
 *
 * @returns {Object} Cleanup result with count and timestamp
 * @returns {number} result.deletedCount - Number of pastes deleted
 * @returns {number} result.timestamp - Unix timestamp when cleanup occurred
 *
 * @throws {Error} If database operation fails
 *
 * @example
 * const result = cleanupExpiredPastes();
 * console.log(`Deleted ${result.deletedCount} expired pastes`);
 */
function cleanupExpiredPastes() {
  try {
    const now = Date.now();

    // Prepare and execute deletion query
    // Only delete pastes that have an expiration date set AND have expired
    const stmt = db.prepare(`
      DELETE FROM pastes
      WHERE expires_at IS NOT NULL
        AND expires_at < ?
    `);

    const result = stmt.run(now);
    const deletedCount = result.changes;

    // Log cleanup activity
    if (deletedCount > 0) {
      console.log(`[Expiration Service] Cleaned up ${deletedCount} expired paste(s) at ${new Date(now).toISOString()}`);
    } else {
      console.log(`[Expiration Service] No expired pastes found at ${new Date(now).toISOString()}`);
    }

    return {
      deletedCount,
      timestamp: now
    };
  } catch (error) {
    console.error(`[Expiration Service] Error during cleanup: ${error.message}`);
    throw new Error(`Failed to cleanup expired pastes: ${error.message}`);
  }
}

/**
 * Start Expiration Cleanup Background Job
 *
 * Initiates a periodic background job that automatically cleans up
 * expired pastes at regular intervals. The interval is configurable
 * via the CLEANUP_INTERVAL environment variable.
 *
 * Safety Features:
 * - Prevents multiple cleanup jobs from running simultaneously
 * - Runs initial cleanup immediately on start
 * - Logs startup information for monitoring
 * - Handles errors gracefully without crashing the application
 *
 * @returns {boolean} true if started successfully, false if already running
 *
 * @example
 * // Start the background cleanup job
 * if (startExpirationCleanup()) {
 *   console.log('Expiration cleanup service started');
 * } else {
 *   console.log('Cleanup service already running');
 * }
 */
function startExpirationCleanup() {
  // Prevent starting multiple cleanup jobs
  if (cleanupIntervalId !== null) {
    console.warn('[Expiration Service] Cleanup job is already running');
    return false;
  }

  console.log(`[Expiration Service] Starting background cleanup job (interval: ${CLEANUP_INTERVAL}ms = ${CLEANUP_INTERVAL / 60000} minutes)`);

  try {
    // Run initial cleanup immediately on start
    cleanupExpiredPastes();

    // Set up periodic cleanup
    cleanupIntervalId = setInterval(() => {
      try {
        cleanupExpiredPastes();
      } catch (error) {
        // Log error but don't stop the interval
        // This ensures one failed cleanup doesn't prevent future cleanups
        console.error(`[Expiration Service] Cleanup iteration failed: ${error.message}`);
      }
    }, CLEANUP_INTERVAL);

    console.log('[Expiration Service] Background cleanup job started successfully');
    return true;
  } catch (error) {
    console.error(`[Expiration Service] Failed to start cleanup job: ${error.message}`);
    cleanupIntervalId = null;
    return false;
  }
}

/**
 * Stop Expiration Cleanup Background Job
 *
 * Gracefully stops the periodic background cleanup job.
 * This should be called when shutting down the application
 * to ensure clean termination.
 *
 * Cleanup Process:
 * 1. Check if cleanup job is running
 * 2. Clear the interval timer
 * 3. Reset internal state
 * 4. Log shutdown information
 *
 * @returns {boolean} true if stopped successfully, false if not running
 *
 * @example
 * // Stop the background cleanup job
 * process.on('SIGTERM', () => {
 *   stopExpirationCleanup();
 *   process.exit(0);
 * });
 */
function stopExpirationCleanup() {
  if (cleanupIntervalId === null) {
    console.warn('[Expiration Service] No cleanup job is currently running');
    return false;
  }

  try {
    // Clear the interval
    clearInterval(cleanupIntervalId);
    cleanupIntervalId = null;

    console.log('[Expiration Service] Background cleanup job stopped successfully');
    return true;
  } catch (error) {
    console.error(`[Expiration Service] Error stopping cleanup job: ${error.message}`);
    return false;
  }
}

/**
 * Get Cleanup Service Status
 *
 * Returns information about the current state of the expiration service.
 * Useful for health checks and monitoring.
 *
 * @returns {Object} Service status information
 * @returns {boolean} status.isRunning - Whether cleanup job is active
 * @returns {number} status.intervalMs - Cleanup interval in milliseconds
 * @returns {number} status.intervalMinutes - Cleanup interval in minutes
 *
 * @example
 * const status = getCleanupStatus();
 * console.log(`Cleanup service running: ${status.isRunning}`);
 */
function getCleanupStatus() {
  return {
    isRunning: cleanupIntervalId !== null,
    intervalMs: CLEANUP_INTERVAL,
    intervalMinutes: CLEANUP_INTERVAL / 60000
  };
}

// Export service functions
module.exports = {
  startExpirationCleanup,
  stopExpirationCleanup,
  cleanupExpiredPastes,
  getCleanupStatus
};
