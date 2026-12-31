const express = require('express');
const authController = require('../../controllers/authController');
const { authenticate } = require('../../middleware/auth');

const router = express.Router();

// Giới hạn tần suất đăng ký theo IP (chống spam, không cần phụ thuộc ngoài)
const registerBuckets = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 20;

function registerRateLimit(req, res, next) {
  const ip = req.ip || req.connection?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = registerBuckets.get(ip);

  if (!entry || now > entry.resetAt) {
    registerBuckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return next();
  }

  entry.count += 1;
  if (entry.count > MAX_ATTEMPTS) {
    return res.status(429).json({
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Bạn đã gửi quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau ít phút.',
      },
    });
  }

  return next();
}

router.post('/login', authController.login);
router.post('/register', registerRateLimit, authController.register);
router.get('/me', authenticate, authController.getMe);

module.exports = router;
