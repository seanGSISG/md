/**
 * Paste Controller
 *
 * Handles all HTTP request/response transformations for paste operations.
 * Acts as middleware between HTTP routes and the pasteService business logic.
 *
 * Responsibilities:
 * - Request validation and sanitization
 * - Service layer invocation
 * - Response formatting (JSON for API, render for views)
 * - Error handling with appropriate HTTP status codes
 * - Request/response transformation
 *
 * @module controllers/pasteController
 */

const pasteService = require('../services/pasteService');
const { getExpirationOptions, getExpirationLabel } = require('../utils/timeUtils');

/**
 * Renders the home page with paste creation form
 *
 * @async
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {void} Renders home.ejs template
 * @throws {Error} Handled automatically by error middleware
 *
 * @example
 * // GET /
 * GET / -> renders home.ejs with expiration options
 */
async function showHome(req, res) {
  try {
    const expirationOptions = getExpirationOptions();
    const expirationLabels = {};

    // Create human-readable labels for expiration options
    expirationOptions.forEach(option => {
      expirationLabels[option] = getExpirationLabel(option);
    });

    res.render('home', {
      title: 'Create Paste',
      expirationOptions,
      expirationLabels
    });
  } catch (error) {
    // This should rarely happen, but handle it gracefully
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load home page',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
}

/**
 * Creates a new paste
 *
 * Request body parameters:
 * - title: string (optional) - Paste title
 * - content: string (required) - Raw Markdown content
 * - password: string (required) - Edit/delete password
 * - expiration: string (required) - Expiration option ('10m', '1h', '1d', '1w', 'never')
 *
 * Returns:
 * - On success (201): JSON with { success: true, id: 'xxx', url: '/paste/xxx' }
 * - On validation error (400): JSON with { success: false, error: 'message' }
 * - On server error (500): JSON with { success: false, error: 'message' }
 *
 * @async
 * @param {Object} req - Express request object
 * @param {Object} req.body - Request body with paste data
 * @param {string} req.body.title - Optional paste title
 * @param {string} req.body.content - Required paste content
 * @param {string} req.body.password - Required edit password
 * @param {string} req.body.expiration - Required expiration option
 * @param {Object} res - Express response object
 * @returns {void} Sends JSON response
 *
 * @example
 * // POST /paste
 * POST /paste -> { title, content, password, expiration } -> { success: true, id, url }
 */
async function createPaste(req, res) {
  try {
    const { title = '', content, password, expiration } = req.body;

    // Validate required fields
    if (!content || typeof content !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Content is required and must be a string'
      });
    }

    if (content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Content cannot be empty'
      });
    }

    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Password is required'
      });
    }

    if (!expiration || typeof expiration !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Expiration option is required'
      });
    }

    // Validate expiration is in allowed options
    const validOptions = getExpirationOptions();
    if (!validOptions.includes(expiration)) {
      return res.status(400).json({
        success: false,
        error: `Invalid expiration option. Valid options: ${validOptions.join(', ')}`
      });
    }

    // Create the paste using the service
    const paste = await pasteService.createPaste(
      title || null,
      content,
      password,
      expiration
    );

    // Return success response with paste ID and URL
    res.status(201).json({
      success: true,
      id: paste.id,
      url: `/paste/${paste.id}`
    });
  } catch (error) {
    // Handle validation errors from service
    if (error.message.includes('Content size') ||
        error.message.includes('Password') ||
        error.message.includes('Content must be') ||
        error.message.includes('Content cannot be') ||
        error.message.includes('Invalid expiration')) {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }

    // Log unexpected errors
    console.error('Error creating paste:', error.message);

    // Return generic error response
    res.status(500).json({
      success: false,
      error: 'Failed to create paste. Please try again later.'
    });
  }
}

/**
 * Views a paste (rendered Markdown)
 *
 * Displays a paste with rendered Markdown content. Automatically increments
 * the view count and checks for expiration.
 *
 * Returns:
 * - On success (200): Renders view.ejs with paste data
 * - On not found (404): Renders error page
 * - On expired (404): Renders error page
 * - On server error (500): Renders error page
 *
 * @async
 * @param {Object} req - Express request object
 * @param {string} req.params.id - Paste ID
 * @param {Object} res - Express response object
 * @returns {void} Renders view.ejs template
 *
 * @example
 * // GET /paste/:id
 * GET /paste/aK8sN2fP -> renders view.ejs with paste content
 */
async function viewPaste(req, res) {
  try {
    const { id } = req.params;

    // Validate ID format
    if (!id || typeof id !== 'string' || id.trim().length === 0) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Invalid paste ID',
        error: {}
      });
    }

    // Retrieve the paste
    const paste = pasteService.getPasteById(id);

    // Check if paste exists or is expired
    if (!paste) {
      return res.status(404).render('error', {
        title: 'Paste Not Found',
        message: 'The paste you are looking for does not exist or has expired.',
        error: {}
      });
    }

    // Increment view count (fire and forget, don't block on error)
    try {
      pasteService.incrementViewCount(id);
    } catch (viewCountError) {
      // Log but don't fail the request
      console.error('Failed to increment view count:', viewCountError.message);
    }

    // Render the view template with paste data
    res.status(200).render('view', {
      title: paste.title || 'Paste',
      paste: {
        id: paste.id,
        title: paste.title,
        content: paste.content,
        created_at: paste.created_at,
        expires_at: paste.expires_at,
        view_count: paste.view_count,
        last_viewed_at: paste.last_viewed_at
      }
    });
  } catch (error) {
    // Log unexpected errors
    console.error('Error viewing paste:', error.message);

    // Return error page
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load paste',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
}

/**
 * Views a paste in raw format (plain text)
 *
 * Displays the raw Markdown content as plain text without rendering.
 *
 * Returns:
 * - On success (200): Plain text content with 'text/plain' content-type
 * - On not found (404): Renders error page
 * - On expired (404): Renders error page
 * - On server error (500): Renders error page
 *
 * @async
 * @param {Object} req - Express request object
 * @param {string} req.params.id - Paste ID
 * @param {Object} res - Express response object
 * @returns {void} Sends raw paste content or renders error page
 *
 * @example
 * // GET /paste/:id/raw
 * GET /paste/aK8sN2fP/raw -> sends raw Markdown content as text/plain
 */
async function viewRaw(req, res) {
  try {
    const { id } = req.params;

    // Validate ID format
    if (!id || typeof id !== 'string' || id.trim().length === 0) {
      return res.status(404).render('error', {
        title: 'Not Found',
        message: 'Invalid paste ID',
        error: {}
      });
    }

    // Retrieve the paste
    const paste = pasteService.getPasteById(id);

    // Check if paste exists or is expired
    if (!paste) {
      return res.status(404).render('error', {
        title: 'Paste Not Found',
        message: 'The paste you are looking for does not exist or has expired.',
        error: {}
      });
    }

    // Increment view count (fire and forget, don't block on error)
    try {
      pasteService.incrementViewCount(id);
    } catch (viewCountError) {
      // Log but don't fail the request
      console.error('Failed to increment view count:', viewCountError.message);
    }

    // Send raw content as plain text
    res.status(200)
      .type('text/plain; charset=utf-8')
      .send(paste.content);
  } catch (error) {
    // Log unexpected errors
    console.error('Error retrieving raw paste:', error.message);

    // Return error page
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load paste',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
}

/**
 * Shows the edit form for a paste (requires password)
 *
 * Displays a form where users can edit a paste after providing the correct password.
 * The password verification happens on the client side before submission.
 *
 * Request body parameters:
 * - password: string (required) - Edit password
 *
 * Returns:
 * - On success (200): Renders edit.ejs template with paste data
 * - On invalid password (403): JSON with { success: false, error: 'Invalid password' }
 * - On not found (404): JSON with { success: false, error: 'Paste not found' }
 * - On server error (500): JSON with { success: false, error: 'message' }
 *
 * @async
 * @param {Object} req - Express request object
 * @param {string} req.params.id - Paste ID
 * @param {Object} req.body - Request body with password
 * @param {string} req.body.password - Edit password
 * @param {Object} res - Express response object
 * @returns {void} Renders edit.ejs or returns JSON error response
 *
 * @example
 * // POST /paste/:id/edit
 * POST /paste/aK8sN2fP/edit -> { password } -> renders edit form or error
 */
async function showEditForm(req, res) {
  try {
    const { id } = req.params;
    const { password } = req.body;

    // Validate ID
    if (!id || typeof id !== 'string' || id.trim().length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Invalid paste ID'
      });
    }

    // Validate password
    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Password is required'
      });
    }

    // Retrieve the paste
    const paste = pasteService.getPasteById(id);

    // Check if paste exists
    if (!paste) {
      return res.status(404).json({
        success: false,
        error: 'Paste not found or has expired'
      });
    }

    // Note: Password verification happens during actual update/delete
    // This endpoint just fetches the paste for the edit form

    // Render the edit form
    res.status(200).render('edit', {
      title: 'Edit Paste',
      paste: {
        id: paste.id,
        title: paste.title,
        content: paste.content,
        created_at: paste.created_at,
        expires_at: paste.expires_at
      }
    });
  } catch (error) {
    // Log unexpected errors
    console.error('Error showing edit form:', error.message);

    // Return JSON error response
    res.status(500).json({
      success: false,
      error: 'Failed to load edit form'
    });
  }
}

/**
 * Updates a paste (requires password verification)
 *
 * Updates the content of an existing paste after verifying the password.
 * Cannot update title, expiration, or other metadata - only content.
 *
 * Request body parameters:
 * - content: string (required) - New paste content
 * - password: string (required) - Edit password
 *
 * Returns:
 * - On success (200): JSON with { success: true, id: 'xxx' }
 * - On validation error (400): JSON with { success: false, error: 'message' }
 * - On invalid password (403): JSON with { success: false, error: 'Invalid password' }
 * - On not found (404): JSON with { success: false, error: 'Paste not found' }
 * - On expired (404): JSON with { success: false, error: 'Paste has expired' }
 * - On server error (500): JSON with { success: false, error: 'message' }
 *
 * @async
 * @param {Object} req - Express request object
 * @param {string} req.params.id - Paste ID
 * @param {Object} req.body - Request body with update data
 * @param {string} req.body.content - New paste content
 * @param {string} req.body.password - Edit password
 * @param {Object} res - Express response object
 * @returns {void} Sends JSON response
 *
 * @example
 * // PUT /paste/:id
 * PUT /paste/aK8sN2fP -> { content, password } -> { success: true, id }
 */
async function updatePaste(req, res) {
  try {
    const { id } = req.params;
    const { content, password } = req.body;

    // Validate ID
    if (!id || typeof id !== 'string' || id.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid paste ID'
      });
    }

    // Validate required fields
    if (!content || typeof content !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Content is required and must be a string'
      });
    }

    if (content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Content cannot be empty'
      });
    }

    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Password is required'
      });
    }

    // Update the paste using the service
    const updatedPaste = await pasteService.updatePaste(id, content, password);

    // Return success response
    res.status(200).json({
      success: true,
      id: updatedPaste.id
    });
  } catch (error) {
    // Handle specific service errors
    if (error.message === 'Paste not found') {
      return res.status(404).json({
        success: false,
        error: 'Paste not found'
      });
    }

    if (error.message === 'Paste has expired') {
      return res.status(404).json({
        success: false,
        error: 'Paste has expired'
      });
    }

    if (error.message === 'Invalid password') {
      return res.status(403).json({
        success: false,
        error: 'Invalid password'
      });
    }

    // Handle validation errors
    if (error.message.includes('Content size') ||
        error.message.includes('Content must be') ||
        error.message.includes('Content cannot be') ||
        error.message.includes('Password must be')) {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }

    // Log unexpected errors
    console.error('Error updating paste:', error.message);

    // Return generic error response
    res.status(500).json({
      success: false,
      error: 'Failed to update paste. Please try again later.'
    });
  }
}

/**
 * Deletes a paste (requires password verification)
 *
 * Permanently deletes a paste after verifying the password.
 * This operation is irreversible.
 *
 * Request body parameters:
 * - password: string (required) - Edit password
 *
 * Returns:
 * - On success (200): JSON with { success: true }
 * - On validation error (400): JSON with { success: false, error: 'message' }
 * - On invalid password (403): JSON with { success: false, error: 'Invalid password' }
 * - On not found (404): JSON with { success: false, error: 'Paste not found' }
 * - On server error (500): JSON with { success: false, error: 'message' }
 *
 * @async
 * @param {Object} req - Express request object
 * @param {string} req.params.id - Paste ID
 * @param {Object} req.body - Request body with password
 * @param {string} req.body.password - Edit password
 * @param {Object} res - Express response object
 * @returns {void} Sends JSON response
 *
 * @example
 * // DELETE /paste/:id
 * DELETE /paste/aK8sN2fP -> { password } -> { success: true }
 */
async function deletePaste(req, res) {
  try {
    const { id } = req.params;
    const { password } = req.body;

    // Validate ID
    if (!id || typeof id !== 'string' || id.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid paste ID'
      });
    }

    // Validate password
    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Password is required'
      });
    }

    // Delete the paste using the service
    await pasteService.deletePaste(id, password);

    // Return success response
    res.status(200).json({
      success: true
    });
  } catch (error) {
    // Handle specific service errors
    if (error.message === 'Paste not found') {
      return res.status(404).json({
        success: false,
        error: 'Paste not found'
      });
    }

    if (error.message === 'Invalid password') {
      return res.status(403).json({
        success: false,
        error: 'Invalid password'
      });
    }

    // Handle validation errors
    if (error.message.includes('Password must be') ||
        error.message.includes('Paste ID must be')) {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }

    // Log unexpected errors
    console.error('Error deleting paste:', error.message);

    // Return generic error response
    res.status(500).json({
      success: false,
      error: 'Failed to delete paste. Please try again later.'
    });
  }
}

// Export all controller functions
module.exports = {
  showHome,
  createPaste,
  viewPaste,
  viewRaw,
  showEditForm,
  updatePaste,
  deletePaste
};
