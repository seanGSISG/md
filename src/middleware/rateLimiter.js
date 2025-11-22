const rateLimit = require('express-rate-limit');

/**
 * Rate limiter for paste creation
 * Limits users to 10 paste creations per 10 minutes
 */
const createPasteLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10, // Limit each IP to 10 requests per windowMs
  message: 'Too many pastes created from this IP, please try again after 10 minutes',
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res) => {
    res.status(429).render('error', {
      status: 429,
      message: 'Too many pastes created from this IP. Please try again after 10 minutes.',
      body: '',
    });
  },
});

/**
 * General rate limiter for all routes
 * More lenient to allow viewing pastes
 */
const generalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 60, // Limit each IP to 60 requests per windowMs
  message: 'Too many requests from this IP, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).render('error', {
      status: 429,
      message: 'Too many requests from this IP. Please slow down and try again later.',
      body: '',
    });
  },
});

/**
 * Rate limiter for password attempts
 * Stricter to prevent brute force attacks
 */
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 password attempts per windowMs
  message: 'Too many password attempts, please try again after 15 minutes',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful password attempts
  handler: (req, res) => {
    res.status(429).render('error', {
      status: 429,
      message: 'Too many password attempts from this IP. Please try again after 15 minutes.',
      body: '',
    });
  },
});

module.exports = {
  createPasteLimiter,
  generalLimiter,
  passwordLimiter,
};
