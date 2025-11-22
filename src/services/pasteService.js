/**
 * Paste Service
 *
 * Provides CRUD operations for paste management, including:
 * - Creating new pastes with password protection and expiration
 * - Retrieving pastes by ID with expiration checking
 * - Updating paste content with password verification
 * - Deleting pastes with password verification
 * - Tracking paste view counts
 *
 * @module services/pasteService
 */

const db = require('../config/database');
const { generatePasteId } = require('../utils/idGenerator');
const { hashPassword, verifyPassword } = require('./passwordService');
const { getExpirationTimestamp, isPasteExpired } = require('../utils/timeUtils');

/**
 * Default maximum paste size in KB if not specified in environment
 * @constant {number}
 */
const DEFAULT_MAX_PASTE_SIZE_KB = 100;

/**
 * Dummy bcrypt hash used for timing attack prevention
 * This is a valid bcrypt hash of the string "dummy_password"
 * Used when a paste doesn't exist to maintain consistent timing
 * @constant {string}
 */
const DUMMY_PASSWORD_HASH = '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYqYqYqYqYq';

/**
 * Validates that content size doesn't exceed the maximum allowed size.
 *
 * @param {string} content - The content to validate
 * @throws {Error} If content exceeds MAX_PASTE_SIZE_KB
 */
function validateContentSize(content) {
  const maxSizeKB = parseInt(process.env.MAX_PASTE_SIZE_KB, 10) || DEFAULT_MAX_PASTE_SIZE_KB;
  const contentSizeBytes = Buffer.byteLength(content, 'utf8');
  const contentSizeKB = contentSizeBytes / 1024;

  if (contentSizeKB > maxSizeKB) {
    throw new Error(
      `Content size (${contentSizeKB.toFixed(2)} KB) exceeds maximum allowed size (${maxSizeKB} KB)`
    );
  }
}

/**
 * Creates a new paste with password protection and optional expiration.
 *
 * @async
 * @param {string} title - Optional title for the paste (can be null or empty)
 * @param {string} content - The raw Markdown content of the paste
 * @param {string} password - Password for editing/deleting the paste
 * @param {string} expirationOption - Expiration option ('10m', '1h', '1d', '1w', 'never')
 * @returns {Promise<Object>} Object containing the created paste data
 * @returns {string} return.id - The generated unique ID for the paste
 * @returns {string} return.title - The paste title
 * @returns {string} return.content - The paste content
 * @returns {number} return.created_at - Creation timestamp (Unix milliseconds)
 * @returns {number|null} return.expires_at - Expiration timestamp or null if never expires
 * @returns {number} return.view_count - Initial view count (0)
 *
 * @throws {Error} If content is empty or invalid
 * @throws {Error} If password is empty or invalid
 * @throws {Error} If expiration option is invalid
 * @throws {Error} If database operation fails
 *
 * @example
 * const paste = await createPaste(
 *   'My First Paste',
 *   '# Hello World\nThis is a markdown paste',
 *   'mySecurePassword123',
 *   '1h'
 * );
 * console.log(paste.id); // 'aK8sN2fP'
 */
async function createPaste(title, content, password, expirationOption) {
  // Validate content
  if (!content || typeof content !== 'string') {
    throw new Error('Content must be a non-empty string');
  }

  if (content.trim().length === 0) {
    throw new Error('Content cannot be empty or whitespace only');
  }

  // Validate content size
  validateContentSize(content);

  // Validate password
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string');
  }

  if (password.trim().length === 0) {
    throw new Error('Password cannot be empty or whitespace only');
  }

  // Validate and normalize title
  const normalizedTitle = title && typeof title === 'string' && title.trim().length > 0
    ? title.trim()
    : null;

  try {
    // Generate unique ID
    const id = generatePasteId();

    // Hash password for secure storage
    const passwordHash = await hashPassword(password);

    // Calculate expiration timestamp
    const createdAt = Date.now();
    const expiresAt = getExpirationTimestamp(expirationOption, createdAt);

    // Insert paste into database using a transaction
    const createTransaction = db.transaction(() => {
      const stmt = db.prepare(`
        INSERT INTO pastes (id, title, content, password_hash, created_at, expires_at, view_count, last_viewed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const result = stmt.run(
        id,
        normalizedTitle,
        content,
        passwordHash,
        createdAt,
        expiresAt,
        0,
        null
      );

      if (result.changes === 0) {
        throw new Error('Failed to create paste: No rows inserted');
      }

      // Return the created paste data (without password hash)
      return {
        id,
        title: normalizedTitle,
        content,
        created_at: createdAt,
        expires_at: expiresAt,
        view_count: 0
      };
    });

    return createTransaction();
  } catch (error) {
    // Re-throw validation errors from dependencies
    if (error.message.includes('Invalid expiration option') ||
        error.message.includes('Password must be') ||
        error.message.includes('Failed to hash password')) {
      throw error;
    }

    // Handle database errors
    if (error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
      // Extremely unlikely with nanoid, but handle ID collision
      throw new Error('Failed to create paste: ID collision detected. Please retry.');
    }

    throw new Error(`Failed to create paste: ${error.message}`);
  }
}

/**
 * Retrieves a paste by its ID.
 * Automatically checks if the paste has expired and returns null if expired.
 * Does NOT increment the view count (use incrementViewCount separately).
 *
 * @param {string} id - The unique ID of the paste
 * @returns {Object|null} The paste object if found and not expired, null otherwise
 * @returns {string} return.id - The paste ID
 * @returns {string} return.title - The paste title (may be null)
 * @returns {string} return.content - The raw Markdown content
 * @returns {number} return.created_at - Creation timestamp (Unix milliseconds)
 * @returns {number|null} return.expires_at - Expiration timestamp or null
 * @returns {number} return.view_count - Number of times the paste has been viewed
 * @returns {number|null} return.last_viewed_at - Last view timestamp or null
 *
 * @throws {Error} If ID is invalid
 * @throws {Error} If database operation fails
 *
 * @example
 * const paste = getPasteById('aK8sN2fP');
 * if (paste) {
 *   console.log(paste.content);
 * } else {
 *   console.log('Paste not found or expired');
 * }
 */
function getPasteById(id) {
  // Validate ID
  if (!id || typeof id !== 'string') {
    throw new Error('Paste ID must be a non-empty string');
  }

  if (id.trim().length === 0) {
    throw new Error('Paste ID cannot be empty or whitespace only');
  }

  try {
    const stmt = db.prepare(`
      SELECT id, title, content, created_at, expires_at, view_count, last_viewed_at
      FROM pastes
      WHERE id = ?
    `);

    const paste = stmt.get(id);

    // Return null if paste not found
    if (!paste) {
      return null;
    }

    // Check if paste is expired
    if (isPasteExpired(paste.expires_at)) {
      // Optionally delete the expired paste immediately
      try {
        const deleteStmt = db.prepare('DELETE FROM pastes WHERE id = ?');
        deleteStmt.run(id);
      } catch (deleteError) {
        // Log but don't throw - the important thing is to not return the expired paste
        console.error(`Failed to delete expired paste ${id}:`, deleteError.message);
      }
      return null;
    }

    return paste;
  } catch (error) {
    throw new Error(`Failed to retrieve paste: ${error.message}`);
  }
}

/**
 * Updates the content of an existing paste after verifying the password.
 * Cannot update title, expiration, or other metadata - only content.
 *
 * @async
 * @param {string} id - The unique ID of the paste to update
 * @param {string} content - The new content for the paste
 * @param {string} password - The password for verification
 * @returns {Promise<Object>} The updated paste object
 * @returns {string} return.id - The paste ID
 * @returns {string} return.title - The paste title
 * @returns {string} return.content - The updated content
 * @returns {number} return.created_at - Creation timestamp
 * @returns {number|null} return.expires_at - Expiration timestamp
 * @returns {number} return.view_count - View count
 *
 * @throws {Error} If ID is invalid
 * @throws {Error} If content is invalid or empty
 * @throws {Error} If password is invalid or empty
 * @throws {Error} If paste is not found or expired
 * @throws {Error} If password verification fails
 * @throws {Error} If database operation fails
 *
 * @example
 * try {
 *   const updated = await updatePaste(
 *     'aK8sN2fP',
 *     '# Updated Content\nThis has been modified',
 *     'mySecurePassword123'
 *   );
 *   console.log('Paste updated successfully');
 * } catch (error) {
 *   console.error('Update failed:', error.message);
 * }
 */
async function updatePaste(id, content, password) {
  // Validate ID
  if (!id || typeof id !== 'string' || id.trim().length === 0) {
    throw new Error('Paste ID must be a non-empty string');
  }

  // Validate content
  if (!content || typeof content !== 'string') {
    throw new Error('Content must be a non-empty string');
  }

  if (content.trim().length === 0) {
    throw new Error('Content cannot be empty or whitespace only');
  }

  // Validate content size
  validateContentSize(content);

  // Validate password
  if (!password || typeof password !== 'string' || password.trim().length === 0) {
    throw new Error('Password must be a non-empty string');
  }

  try {
    // Retrieve the paste with password hash
    const stmt = db.prepare(`
      SELECT id, title, content, password_hash, created_at, expires_at, view_count
      FROM pastes
      WHERE id = ?
    `);

    const paste = stmt.get(id);

    // To prevent timing attacks, always verify the password even if paste doesn't exist
    // Use a dummy hash for non-existent pastes to maintain consistent timing
    const hashToVerify = paste ? paste.password_hash : DUMMY_PASSWORD_HASH;
    const isPasswordValid = await verifyPassword(password, hashToVerify);

    // Check if paste exists (after password verification to prevent timing attacks)
    if (!paste) {
      throw new Error('Paste not found');
    }

    // Check if paste is expired
    if (isPasteExpired(paste.expires_at)) {
      // Delete expired paste
      try {
        const deleteStmt = db.prepare('DELETE FROM pastes WHERE id = ?');
        deleteStmt.run(id);
      } catch (deleteError) {
        console.error(`Failed to delete expired paste ${id}:`, deleteError.message);
      }
      throw new Error('Paste has expired');
    }

    // Verify password was valid
    if (!isPasswordValid) {
      throw new Error('Invalid password');
    }

    // Update the paste content using a transaction
    const updateTransaction = db.transaction(() => {
      const updateStmt = db.prepare(`
        UPDATE pastes
        SET content = ?
        WHERE id = ?
      `);

      const result = updateStmt.run(content, id);

      if (result.changes === 0) {
        throw new Error('Failed to update paste: No rows affected');
      }

      // Return the updated paste data (without password hash)
      return {
        id: paste.id,
        title: paste.title,
        content: content,
        created_at: paste.created_at,
        expires_at: paste.expires_at,
        view_count: paste.view_count
      };
    });

    return updateTransaction();
  } catch (error) {
    // Re-throw specific errors as-is
    if (error.message === 'Paste not found' ||
        error.message === 'Paste has expired' ||
        error.message === 'Invalid password') {
      throw error;
    }

    // Wrap other errors
    throw new Error(`Failed to update paste: ${error.message}`);
  }
}

/**
 * Deletes a paste after verifying the password.
 * This operation is irreversible.
 *
 * @async
 * @param {string} id - The unique ID of the paste to delete
 * @param {string} password - The password for verification
 * @returns {Promise<boolean>} True if deletion was successful
 *
 * @throws {Error} If ID is invalid
 * @throws {Error} If password is invalid or empty
 * @throws {Error} If paste is not found
 * @throws {Error} If password verification fails
 * @throws {Error} If database operation fails
 *
 * @example
 * try {
 *   await deletePaste('aK8sN2fP', 'mySecurePassword123');
 *   console.log('Paste deleted successfully');
 * } catch (error) {
 *   console.error('Delete failed:', error.message);
 * }
 */
async function deletePaste(id, password) {
  // Validate ID
  if (!id || typeof id !== 'string' || id.trim().length === 0) {
    throw new Error('Paste ID must be a non-empty string');
  }

  // Validate password
  if (!password || typeof password !== 'string' || password.trim().length === 0) {
    throw new Error('Password must be a non-empty string');
  }

  try {
    // Retrieve the paste with password hash
    const stmt = db.prepare(`
      SELECT id, password_hash
      FROM pastes
      WHERE id = ?
    `);

    const paste = stmt.get(id);

    // To prevent timing attacks, always verify the password even if paste doesn't exist
    // Use a dummy hash for non-existent pastes to maintain consistent timing
    const hashToVerify = paste ? paste.password_hash : DUMMY_PASSWORD_HASH;
    const isPasswordValid = await verifyPassword(password, hashToVerify);

    // Check if paste exists (after password verification to prevent timing attacks)
    if (!paste) {
      throw new Error('Paste not found');
    }

    // Verify password was valid
    if (!isPasswordValid) {
      throw new Error('Invalid password');
    }

    // Delete the paste using a transaction
    const deleteTransaction = db.transaction(() => {
      const deleteStmt = db.prepare('DELETE FROM pastes WHERE id = ?');
      const result = deleteStmt.run(id);

      if (result.changes === 0) {
        throw new Error('Failed to delete paste: No rows affected');
      }

      return true;
    });

    return deleteTransaction();
  } catch (error) {
    // Re-throw specific errors as-is
    if (error.message === 'Paste not found' ||
        error.message === 'Invalid password') {
      throw error;
    }

    // Wrap other errors
    throw new Error(`Failed to delete paste: ${error.message}`);
  }
}

/**
 * Increments the view count for a paste and updates the last viewed timestamp.
 * This should be called when a paste is successfully viewed.
 * Does not throw errors for missing pastes - fails silently for better UX.
 *
 * @param {string} id - The unique ID of the paste
 * @returns {boolean} True if view count was incremented, false if paste not found
 *
 * @throws {Error} If ID is invalid
 * @throws {Error} If database operation fails
 *
 * @example
 * const success = incrementViewCount('aK8sN2fP');
 * if (success) {
 *   console.log('View count incremented');
 * }
 */
function incrementViewCount(id) {
  // Validate ID
  if (!id || typeof id !== 'string' || id.trim().length === 0) {
    throw new Error('Paste ID must be a non-empty string');
  }

  try {
    const stmt = db.prepare(`
      UPDATE pastes
      SET view_count = view_count + 1,
          last_viewed_at = ?
      WHERE id = ?
    `);

    const result = stmt.run(Date.now(), id);

    // Return true if a row was updated, false if paste not found
    return result.changes > 0;
  } catch (error) {
    throw new Error(`Failed to increment view count: ${error.message}`);
  }
}

module.exports = {
  createPaste,
  getPasteById,
  updatePaste,
  deletePaste,
  incrementViewCount
};
