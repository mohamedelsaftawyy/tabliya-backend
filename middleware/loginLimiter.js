const rateLimit = require('express-rate-limit');

// Rate limiting to stop password guessing (brute force)
// Each IP can try to log in 5 times per minute; the 6th attempt gets 429 Too Many Requests
const loginLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 5, // Limit each IP to 5 login requests per windowMs
  message: 'Too many login attempts from this IP, please try again later.'
});

module.exports = loginLimiter;