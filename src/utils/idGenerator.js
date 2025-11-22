/**
 * ID Generator Utility
 *
 * Provides a wrapper around nanoid for generating short, unique,
 * URL-safe identifiers for pastes.
 *
 * @module utils/idGenerator
 */

const { nanoid } = require('nanoid');

/**
 * Default length for generated IDs.
 * 8 characters provides ~50 years to have a 1% probability of at least one collision
 * when generating 1000 IDs per hour.
 *
 * @constant {number}
 */
const ID_LENGTH = 8;

/**
 * Generates a short, unique, URL-safe ID for paste identification.
 *
 * The generated ID uses nanoid's default alphabet (A-Za-z0-9_-) which is
 * URL-safe and doesn't require encoding. The 8-character length provides
 * excellent collision resistance for pastebin use cases.
 *
 * @returns {string} A unique 8-character URL-safe ID (e.g., 'aK8sN2fP')
 *
 * @example
 * const id = generatePasteId();
 * console.log(id); // 'xB9mQ4pL'
 *
 * @example
 * // Use in paste creation
 * const pasteId = generatePasteId();
 * const pasteUrl = `/paste/${pasteId}`;
 */
function generatePasteId() {
  return nanoid(ID_LENGTH);
}

module.exports = {
  generatePasteId,
  ID_LENGTH,
};
