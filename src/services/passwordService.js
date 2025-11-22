/**
 * Password Service
 *
 * Provides secure password hashing and verification using bcrypt.
 * Uses BCRYPT_ROUNDS from environment configuration (default: 12).
 *
 * @module services/passwordService
 */

const bcrypt = require('bcrypt');

/**
 * Default number of bcrypt salt rounds if not specified in environment
 * @constant {number}
 */
const DEFAULT_BCRYPT_ROUNDS = 12;

/**
 * Hashes a plaintext password using bcrypt.
 *
 * @async
 * @param {string} password - The plaintext password to hash
 * @returns {Promise<string>} The bcrypt hash of the password
 * @throws {Error} If password is empty or hashing fails
 *
 * @example
 * const hash = await hashPassword('mySecurePassword123');
 * // Returns: $2b$12$...
 */
async function hashPassword(password) {
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string');
  }

  if (password.trim().length === 0) {
    throw new Error('Password cannot be empty or whitespace only');
  }

  try {
    const rounds = parseInt(process.env.BCRYPT_ROUNDS, 10) || DEFAULT_BCRYPT_ROUNDS;

    // Validate rounds is a reasonable number
    if (rounds < 4 || rounds > 31) {
      throw new Error('BCRYPT_ROUNDS must be between 4 and 31');
    }

    return await bcrypt.hash(password, rounds);
  } catch (error) {
    // Re-throw bcrypt errors or our validation errors
    if (error.message.includes('BCRYPT_ROUNDS') ||
        error.message.includes('Password')) {
      throw error;
    }
    throw new Error(`Failed to hash password: ${error.message}`);
  }
}

/**
 * Verifies a plaintext password against a bcrypt hash.
 *
 * @async
 * @param {string} password - The plaintext password to verify
 * @param {string} hash - The bcrypt hash to compare against
 * @returns {Promise<boolean>} True if password matches hash, false otherwise
 * @throws {Error} If password or hash is invalid
 *
 * @example
 * const isValid = await verifyPassword('mySecurePassword123', storedHash);
 * if (isValid) {
 *   console.log('Password is correct!');
 * }
 */
async function verifyPassword(password, hash) {
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string');
  }

  if (!hash || typeof hash !== 'string') {
    throw new Error('Hash must be a non-empty string');
  }

  // Basic bcrypt hash format validation (starts with $2a$, $2b$, or $2y$)
  if (!hash.match(/^\$2[aby]\$\d{2}\$/)) {
    throw new Error('Invalid bcrypt hash format');
  }

  try {
    return await bcrypt.compare(password, hash);
  } catch (error) {
    // Re-throw our validation errors
    if (error.message.includes('must be') ||
        error.message.includes('Invalid')) {
      throw error;
    }
    throw new Error(`Failed to verify password: ${error.message}`);
  }
}

module.exports = {
  hashPassword,
  verifyPassword,
};
