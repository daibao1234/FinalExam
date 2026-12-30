const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { User } = require('../models/User');
const { asyncHandler, unauthorized } = require('../utils/errors');
const { requireNonEmptyString, isValidEmail } = require('../utils/validators');
const { sendSuccess, toUserDTO } = require('../utils/dto');

const login = asyncHandler(async (req, res) => {
  const emailRaw = requireNonEmptyString(req.body.email, 'Email').toLowerCase();
  const password = requireNonEmptyString(req.body.password, 'Mật khẩu');

  if (!isValidEmail(emailRaw)) {
    throw unauthorized('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
  }

  const user = await User.findOne({ email: emailRaw }).select('+passwordHash');
  if (!user) {
    throw unauthorized('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
  }

  if (!user.isActive) {
    throw unauthorized('ACCOUNT_DISABLED', 'Tài khoản đã bị khóa.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw unauthorized('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
  }

  const token = jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  return sendSuccess(res, {
    token,
    user: toUserDTO(user),
  });
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, toUserDTO(req.user));
});

module.exports = { login, getMe };
