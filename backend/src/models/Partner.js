const mongoose = require('mongoose');

const partnerSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Tên công ty đối tác là bắt buộc.'],
      trim: true,
      maxlength: [200, 'Tên công ty không vượt quá 200 ký tự.'],
    },
    taxCode: {
      type: String,
      required: [true, 'Mã số thuế là bắt buộc.'],
      unique: true,
      trim: true,
      maxlength: [50, 'Mã số thuế không vượt quá 50 ký tự.'],
    },
    contactPerson: {
      type: String,
      required: [true, 'Người liên hệ là bắt buộc.'],
      trim: true,
      maxlength: [120, 'Tên người liên hệ không vượt quá 120 ký tự.'],
    },
    phone: {
      type: String,
      required: [true, 'Số điện thoại là bắt buộc.'],
      trim: true,
      maxlength: [30, 'Số điện thoại không vượt quá 30 ký tự.'],
    },
    email: {
      type: String,
      required: [true, 'Email đối tác là bắt buộc.'],
      lowercase: true,
      trim: true,
    },
    customerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Tài khoản khách hàng là bắt buộc.'],
    },
    assignedStaffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Nhân viên phụ trách là bắt buộc.'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

partnerSchema.index({ assignedStaffId: 1 });
partnerSchema.index({ customerUserId: 1 });

const Partner = mongoose.model('Partner', partnerSchema, 'partners');

module.exports = { Partner };
