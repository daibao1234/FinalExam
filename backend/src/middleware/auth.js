const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { User } = require('../models/User');
const { unauthorized } = require('../utils/errors');

async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw unauthorized('MISSING_TOKEN', 'Thiếu header Authorization: Bearer <token>.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw unauthorized('MISSING_TOKEN', 'Token đăng nhập không hợp lệ.');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw unauthorized('TOKEN_EXPIRED', 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
      }
      throw unauthorized('INVALID_TOKEN', 'Token đăng nhập không hợp lệ.');
    }

    const user = await User.findById(decoded.sub).select('-passwordHash');
    if (!user) {
      throw unauthorized('USER_NOT_FOUND', 'Tài khoản không còn tồn tại.');
    }
    if (!user.isActive) {
      throw unauthorized('ACCOUNT_DISABLED', 'Tài khoản đã bị khóa.');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { authenticate };
