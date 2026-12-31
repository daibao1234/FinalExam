const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { User } = require('../models/User');
const { asyncHandler, badRequest, conflict, unauthorized } = require('../utils/errors');
const { requireNonEmptyString, isValidEmail, isValidPhone } = require('../utils/validators');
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
    throw unauthorized('ACCOUNT_DISABLED', 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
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

// Đăng ký công khai: CHỈ cấp quyền CUSTOMER, tuyệt đối bỏ qua role từ client
const register = asyncHandler(async (req, res) => {
  const name = requireNonEmptyString(req.body.name, 'Họ và tên');
  const email = requireNonEmptyString(req.body.email, 'Email').toLowerCase();
  const phone = requireNonEmptyString(req.body.phone, 'Số điện thoại');
  const password = requireNonEmptyString(req.body.password, 'Mật khẩu');
  const confirmPassword = req.body.confirmPassword;
  const companyName =
    typeof req.body.companyName === 'string' ? req.body.companyName.trim().slice(0, 200) : '';

  if (name.length < 2 || name.length > 120) {
    throw badRequest('INVALID_NAME', 'Họ và tên phải từ 2 đến 120 ký tự.');
  }
  if (!isValidEmail(email)) {
    throw badRequest('INVALID_EMAIL', 'Địa chỉ email không đúng định dạng.');
  }
  if (!isValidPhone(phone)) {
    throw badRequest('INVALID_PHONE', 'Số điện thoại không hợp lệ (cần 9–15 chữ số).');
  }
  if (password.length < 6 || password.length > 128) {
    throw badRequest('WEAK_PASSWORD', 'Mật khẩu phải có tối thiểu 6 ký tự.');
  }
  if (confirmPassword !== undefined && password !== String(confirmPassword)) {
    throw badRequest('PASSWORD_MISMATCH', 'Mật khẩu xác nhận không trùng khớp.');
  }

  const existing = await User.findOne({ email }).select('_id').lean();
  if (existing) {
    throw conflict('EMAIL_EXISTS', 'Email này đã được đăng ký trong hệ thống.');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  // Bảo mật bắt buộc: luôn gán cứng role = 'CUSTOMER' và isActive = true ở Backend
  const user = await User.create({
    name,
    email,
    phone,
    companyName,
    passwordHash,
    role: 'CUSTOMER',
    isActive: true,
  });

  return sendSuccess(
    res,
    {
      message: 'Đăng ký tài khoản thành công!',
      user: toUserDTO(user),
    },
    201
  );
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, toUserDTO(req.user));
});

module.exports = { login, register, getMe };
