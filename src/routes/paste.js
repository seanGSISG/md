/**
 * Paste Routes
 *
 * Defines all HTTP routes for paste-related operations.
 * Routes map HTTP requests to controller functions.
 *
 * Supported Routes:
 * - GET  /                    -> Home page (create form)
 * - POST /paste               -> Create new paste
 * - GET  /paste/:id           -> View paste (rendered Markdown)
 * - GET  /paste/:id/raw       -> View raw content
 * - POST /paste/:id/edit      -> Show edit form (requires password)
 * - PUT  /paste/:id           -> Update paste (requires password)
 * - DELETE /paste/:id         -> Delete paste (requires password)
 *
 * @module routes/paste
 */

const express = require('express');
const pasteController = require('../controllers/pasteController');

const router = express.Router();

/**
 * GET / - Show home page
 *
 * Displays the paste creation form with available expiration options.
 *
 * @route GET /
 * @returns {void} Renders home.ejs template
 *
 * Response Template Variables:
 * - title: string - Page title
 * - expirationOptions: string[] - Available expiration options ('10m', '1h', etc.)
 * - expirationLabels: Object - Human-readable labels for each option
 */
router.get('/', pasteController.showHome);

/**
 * POST /paste - Create new paste
 *
 * Creates a new paste with the provided content and password protection.
 * Accepts optional title and required expiration option.
 *
 * @route POST /paste
 * @param {string} title - Optional paste title
 * @param {string} content - Required paste content (Markdown)
 * @param {string} password - Required edit/delete password
 * @param {string} expiration - Required expiration option ('10m', '1h', '1d', '1w', 'never')
 * @returns {Object} JSON response
 *   - success: boolean - Whether creation was successful
 *   - id: string - Generated paste ID (if successful)
 *   - url: string - URL path to view paste (if successful)
 *   - error: string - Error message (if unsuccessful)
 *
 * Status Codes:
 * - 201: Paste created successfully
 * - 400: Validation error (missing/invalid fields)
 * - 500: Server error
 *
 * Example Request:
 * ```
 * POST /paste HTTP/1.1
 * Content-Type: application/json
 *
 * {
 *   "title": "My Paste",
 *   "content": "# Hello World\nThis is markdown",
 *   "password": "myPassword123",
 *   "expiration": "1h"
 * }
 * ```
 *
 * Example Response (201):
 * ```
 * {
 *   "success": true,
 *   "id": "aK8sN2fP",
 *   "url": "/paste/aK8sN2fP"
 * }
 * ```
 */
router.post('/paste', pasteController.createPaste);

/**
 * GET /paste/:id - View paste
 *
 * Displays a paste with rendered Markdown content.
 * Automatically increments view count and checks for expiration.
 *
 * @route GET /paste/:id
 * @param {string} id - Unique paste identifier
 * @returns {void} Renders view.ejs template with paste data
 *
 * Response Template Variables:
 * - title: string - Paste title or 'Paste' if no title
 * - paste: Object - Paste data
 *   - id: string - Paste ID
 *   - title: string|null - Paste title
 *   - content: string - Raw Markdown content
 *   - created_at: number - Creation timestamp (Unix milliseconds)
 *   - expires_at: number|null - Expiration timestamp or null
 *   - view_count: number - Number of views
 *   - last_viewed_at: number|null - Last view timestamp
 *
 * Status Codes:
 * - 200: Paste retrieved successfully
 * - 404: Paste not found or expired
 * - 500: Server error
 *
 * Example URL:
 * ```
 * GET /paste/aK8sN2fP HTTP/1.1
 * ```
 */
router.get('/paste/:id', pasteController.viewPaste);

/**
 * GET /paste/:id/raw - View raw paste content
 *
 * Displays the raw Markdown content as plain text without rendering.
 * Useful for copy-paste or downloading the raw content.
 *
 * @route GET /paste/:id/raw
 * @param {string} id - Unique paste identifier
 * @returns {void} Sends raw paste content as text/plain
 *
 * Content-Type: text/plain; charset=utf-8
 *
 * Status Codes:
 * - 200: Raw content sent successfully
 * - 404: Paste not found or expired
 * - 500: Server error
 *
 * Example URL:
 * ```
 * GET /paste/aK8sN2fP/raw HTTP/1.1
 * ```
 */
router.get('/paste/:id/raw', pasteController.viewRaw);

/**
 * POST /paste/:id/edit - Show edit form
 *
 * Displays the edit form for a paste. The request includes a password
 * for initial validation, but full password verification happens
 * during the actual update.
 *
 * @route POST /paste/:id/edit
 * @param {string} id - Unique paste identifier
 * @param {string} password - Edit password for validation
 * @returns {void} Renders edit.ejs template or JSON error response
 *
 * Response Template Variables (on success):
 * - title: string - Page title
 * - paste: Object - Paste data
 *   - id: string - Paste ID
 *   - title: string|null - Paste title
 *   - content: string - Raw Markdown content
 *   - created_at: number - Creation timestamp
 *   - expires_at: number|null - Expiration timestamp
 *
 * JSON Response (on error):
 * - success: boolean - false
 * - error: string - Error message
 *
 * Status Codes:
 * - 200: Edit form rendered successfully
 * - 404: Paste not found or expired
 * - 500: Server error
 *
 * Example Request:
 * ```
 * POST /paste/aK8sN2fP/edit HTTP/1.1
 * Content-Type: application/json
 *
 * {
 *   "password": "myPassword123"
 * }
 * ```
 */
router.post('/paste/:id/edit', pasteController.showEditForm);

/**
 * PUT /paste/:id - Update paste
 *
 * Updates the content of an existing paste after verifying the password.
 * Cannot update title, expiration, or other metadata - only content.
 *
 * @route PUT /paste/:id
 * @param {string} id - Unique paste identifier
 * @param {string} content - New paste content (required)
 * @param {string} password - Edit password (required)
 * @returns {Object} JSON response
 *   - success: boolean - Whether update was successful
 *   - id: string - Paste ID (if successful)
 *   - error: string - Error message (if unsuccessful)
 *
 * Status Codes:
 * - 200: Paste updated successfully
 * - 400: Validation error (missing/invalid fields)
 * - 403: Invalid password
 * - 404: Paste not found or expired
 * - 500: Server error
 *
 * Example Request:
 * ```
 * PUT /paste/aK8sN2fP HTTP/1.1
 * Content-Type: application/json
 *
 * {
 *   "content": "# Updated Content\nThis has been modified",
 *   "password": "myPassword123"
 * }
 * ```
 *
 * Example Response (200):
 * ```
 * {
 *   "success": true,
 *   "id": "aK8sN2fP"
 * }
 * ```
 */
router.put('/paste/:id', pasteController.updatePaste);

/**
 * DELETE /paste/:id - Delete paste
 *
 * Permanently deletes a paste after verifying the password.
 * This operation is irreversible.
 *
 * @route DELETE /paste/:id
 * @param {string} id - Unique paste identifier
 * @param {string} password - Edit password (required)
 * @returns {Object} JSON response
 *   - success: boolean - Whether deletion was successful
 *   - error: string - Error message (if unsuccessful)
 *
 * Status Codes:
 * - 200: Paste deleted successfully
 * - 400: Validation error (missing/invalid fields)
 * - 403: Invalid password
 * - 404: Paste not found
 * - 500: Server error
 *
 * Example Request:
 * ```
 * DELETE /paste/aK8sN2fP HTTP/1.1
 * Content-Type: application/json
 *
 * {
 *   "password": "myPassword123"
 * }
 * ```
 *
 * Example Response (200):
 * ```
 * {
 *   "success": true
 * }
 * ```
 */
router.delete('/paste/:id', pasteController.deletePaste);

module.exports = router;
