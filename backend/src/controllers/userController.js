const bcrypt = require('bcryptjs');
const { User, USER_ROLES } = require('../models/User');
const { asyncHandler, badRequest, notFound } = require('../utils/errors');
const {
  assertValidObjectId,
  isValidEmail,
  requireNonEmptyString,
} = require('../utils/validators');
const { sendSuccess, toUserDTO } = require('../utils/dto');

const listUsers = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.role) {
    const role = String(req.query.role).trim().toUpperCase();
    if (!USER_ROLES.includes(role)) {
      throw badRequest('INVALID_ROLE', 'Vai trò lọc không hợp lệ.');
    }
    filter.role = role;
  }

  if (req.query.isActive !== undefined) {
    if (req.query.isActive === 'true') filter.isActive = true;
    if (req.query.isActive === 'false') filter.isActive = false;
  }

  const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 });
  return sendSuccess(res, users.map(toUserDTO));
});

const createUser = asyncHandler(async (req, res) => {
  const name = requireNonEmptyString(req.body.name, 'Họ tên');
  const email = requireNonEmptyString(req.body.email, 'Email').toLowerCase();
  const password = requireNonEmptyString(req.body.password, 'Mật khẩu');
  const role = requireNonEmptyString(req.body.role, 'Vai trò').toUpperCase();

  if (!isValidEmail(email)) {
    throw badRequest('INVALID_EMAIL', 'Email không đúng định dạng.');
  }
  if (password.length < 6) {
    throw badRequest('WEAK_PASSWORD', 'Mật khẩu phải có ít nhất 6 ký tự.');
  }
  if (!USER_ROLES.includes(role)) {
    throw badRequest('INVALID_ROLE', 'Vai trò phải là ADMIN, STAFF hoặc CUSTOMER.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
  });

  return sendSuccess(res, toUserDTO(user), 201);
});

const updateUser = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'ID người dùng');

  const user = await User.findById(req.params.id);
  if (!user) {
    throw notFound('USER_NOT_FOUND', 'Không tìm thấy tài khoản.');
  }

  if (req.body.name !== undefined) {
    user.name = requireNonEmptyString(req.body.name, 'Họ tên');
  }
  if (req.body.role !== undefined) {
    const role = requireNonEmptyString(req.body.role, 'Vai trò').toUpperCase();
    if (!USER_ROLES.includes(role)) {
      throw badRequest('INVALID_ROLE', 'Vai trò không hợp lệ.');
    }
    user.role = role;
  }
  if (req.body.isActive !== undefined) {
    user.isActive = Boolean(req.body.isActive);
  }
  if (req.body.password !== undefined && String(req.body.password).length > 0) {
    if (String(req.body.password).length < 6) {
      throw badRequest('WEAK_PASSWORD', 'Mật khẩu phải có ít nhất 6 ký tự.');
    }
    user.passwordHash = await bcrypt.hash(String(req.body.password), 10);
  }

  await user.save();
  return sendSuccess(res, toUserDTO(user));
});

module.exports = { listUsers, createUser, updateUser };
