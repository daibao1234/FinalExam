const mongoose = require('mongoose');

const USER_ROLES = ['ADMIN', 'STAFF', 'CUSTOMER'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Họ tên là bắt buộc.'],
      trim: true,
      maxlength: [120, 'Họ tên không vượt quá 120 ký tự.'],
    },
    email: {
      type: String,
      required: [true, 'Email là bắt buộc.'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Mật khẩu mã hóa là bắt buộc.'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'Vai trò không hợp lệ.',
      },
      required: [true, 'Vai trò là bắt buộc.'],
    },
    phone: {
      type: String,
      default: '',
      trim: true,
      maxlength: [30, 'Số điện thoại không vượt quá 30 ký tự.'],
    },
    companyName: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Tên công ty không vượt quá 200 ký tự.'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const User = mongoose.model('User', userSchema, 'users');

module.exports = { User, USER_ROLES };
