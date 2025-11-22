/**
 * Time Utilities for Paste Expiration Handling
 * All timestamps are in Unix milliseconds (INTEGER)
 */

/**
 * Expiration options mapping
 * Maps expiration keys to millisecond durations
 * @constant {Object}
 */
const EXPIRATION_OPTIONS = {
  '10m': 10 * 60 * 1000,          // 10 minutes
  '1h': 60 * 60 * 1000,            // 1 hour
  '1d': 24 * 60 * 60 * 1000,       // 1 day
  '1w': 7 * 24 * 60 * 60 * 1000,   // 1 week
  'never': null                     // Never expires
};

/**
 * Get all available expiration option keys
 * @returns {string[]} Array of expiration option keys
 */
function getExpirationOptions() {
  return Object.keys(EXPIRATION_OPTIONS);
}

/**
 * Convert expiration option to timestamp
 * @param {string} expirationOption - Expiration option key ('10m', '1h', '1d', '1w', 'never')
 * @param {number} [baseTime=Date.now()] - Base timestamp to calculate from (defaults to current time)
 * @returns {number|null} Unix timestamp in milliseconds when paste expires, or null for 'never'
 * @throws {Error} If expiration option is invalid
 *
 * @example
 * // Calculate expiration for 1 hour from now
 * const expiresAt = getExpirationTimestamp('1h');
 *
 * @example
 * // Calculate expiration for 1 day from specific time
 * const expiresAt = getExpirationTimestamp('1d', 1700000000000);
 *
 * @example
 * // Never expires
 * const expiresAt = getExpirationTimestamp('never'); // returns null
 */
function getExpirationTimestamp(expirationOption, baseTime = Date.now()) {
  if (!EXPIRATION_OPTIONS.hasOwnProperty(expirationOption)) {
    throw new Error(
      `Invalid expiration option: ${expirationOption}. ` +
      `Valid options: ${getExpirationOptions().join(', ')}`
    );
  }

  const duration = EXPIRATION_OPTIONS[expirationOption];

  // 'never' returns null
  if (duration === null) {
    return null;
  }

  // Calculate expiration timestamp
  return baseTime + duration;
}

/**
 * Check if a paste is expired
 * @param {number|null} expiresAt - Unix timestamp in milliseconds when paste expires, or null
 * @param {number} [currentTime=Date.now()] - Current timestamp to check against (defaults to now)
 * @returns {boolean} True if paste is expired, false otherwise
 *
 * @example
 * // Check if paste with expiration is expired
 * const isExpired = isPasteExpired(1700000000000);
 *
 * @example
 * // Paste that never expires
 * const isExpired = isPasteExpired(null); // returns false
 */
function isPasteExpired(expiresAt, currentTime = Date.now()) {
  // If expiresAt is null, paste never expires
  if (expiresAt === null || expiresAt === undefined) {
    return false;
  }

  // Check if current time is past expiration time
  return currentTime >= expiresAt;
}

/**
 * Format a Unix timestamp for human-readable display
 * @param {number|null} timestamp - Unix timestamp in milliseconds
 * @param {Object} [options={}] - Formatting options
 * @param {string} [options.locale='en-US'] - Locale for date formatting
 * @param {boolean} [options.includeTime=true] - Whether to include time in output
 * @param {boolean} [options.includeSeconds=false] - Whether to include seconds in time
 * @returns {string} Formatted date string, or 'Never' if timestamp is null
 *
 * @example
 * // Format with default options
 * const formatted = formatTimestamp(1700000000000);
 * // Returns: "11/14/2023, 10:13:20 PM"
 *
 * @example
 * // Format date only (no time)
 * const formatted = formatTimestamp(1700000000000, { includeTime: false });
 * // Returns: "11/14/2023"
 *
 * @example
 * // Never expires
 * const formatted = formatTimestamp(null);
 * // Returns: "Never"
 */
function formatTimestamp(timestamp, options = {}) {
  // Default options
  const {
    locale = 'en-US',
    includeTime = true,
    includeSeconds = false
  } = options;

  // Handle null/undefined (never expires)
  if (timestamp === null || timestamp === undefined) {
    return 'Never';
  }

  const date = new Date(timestamp);

  // Build formatting options
  const formatOptions = {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  };

  if (includeTime) {
    formatOptions.hour = 'numeric';
    formatOptions.minute = 'numeric';
    if (includeSeconds) {
      formatOptions.second = 'numeric';
    }
  }

  return date.toLocaleString(locale, formatOptions);
}

/**
 * Get a relative time description (e.g., "in 5 minutes", "2 hours ago")
 * @param {number} timestamp - Unix timestamp in milliseconds
 * @param {number} [currentTime=Date.now()] - Current timestamp to compare against
 * @returns {string} Relative time description
 *
 * @example
 * const future = Date.now() + (60 * 60 * 1000); // 1 hour from now
 * getRelativeTime(future); // Returns: "in 1 hour"
 *
 * @example
 * const past = Date.now() - (30 * 60 * 1000); // 30 minutes ago
 * getRelativeTime(past); // Returns: "30 minutes ago"
 */
function getRelativeTime(timestamp, currentTime = Date.now()) {
  if (timestamp === null || timestamp === undefined) {
    return 'Never';
  }

  const diffMs = timestamp - currentTime;
  const absDiffMs = Math.abs(diffMs);
  const isFuture = diffMs > 0;

  // Calculate time units
  const seconds = Math.floor(absDiffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);

  let value, unit;

  if (weeks > 0) {
    value = weeks;
    unit = weeks === 1 ? 'week' : 'weeks';
  } else if (days > 0) {
    value = days;
    unit = days === 1 ? 'day' : 'days';
  } else if (hours > 0) {
    value = hours;
    unit = hours === 1 ? 'hour' : 'hours';
  } else if (minutes > 0) {
    value = minutes;
    unit = minutes === 1 ? 'minute' : 'minutes';
  } else {
    value = seconds;
    unit = seconds === 1 ? 'second' : 'seconds';
  }

  return isFuture ? `in ${value} ${unit}` : `${value} ${unit} ago`;
}

/**
 * Get human-readable label for expiration option
 * @param {string} expirationOption - Expiration option key
 * @returns {string} Human-readable label
 *
 * @example
 * getExpirationLabel('10m'); // Returns: "10 minutes"
 * getExpirationLabel('1w'); // Returns: "1 week"
 * getExpirationLabel('never'); // Returns: "Never"
 */
function getExpirationLabel(expirationOption) {
  const labels = {
    '10m': '10 minutes',
    '1h': '1 hour',
    '1d': '1 day',
    '1w': '1 week',
    'never': 'Never'
  };

  return labels[expirationOption] || expirationOption;
}

module.exports = {
  EXPIRATION_OPTIONS,
  getExpirationOptions,
  getExpirationTimestamp,
  isPasteExpired,
  formatTimestamp,
  getRelativeTime,
  getExpirationLabel
};
