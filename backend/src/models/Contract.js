const mongoose = require('mongoose');

const CONTRACT_STATUSES = [
  'DRAFT',
  'PENDING_APPROVAL',
  'ACTIVE',
  'EXPIRING_SOON',
  'EXPIRED',
  'TERMINATED',
];

const contractSchema = new mongoose.Schema(
  {
    contractCode: {
      type: String,
      required: [true, 'Mã hợp đồng là bắt buộc.'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [60, 'Mã hợp đồng không vượt quá 60 ký tự.'],
    },
    title: {
      type: String,
      required: [true, 'Tiêu đề hợp đồng là bắt buộc.'],
      trim: true,
      maxlength: [240, 'Tiêu đề hợp đồng không vượt quá 240 ký tự.'],
    },
    partnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Partner',
      required: [true, 'Đối tác là bắt buộc.'],
    },
    assignedStaffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Nhân viên phụ trách là bắt buộc.'],
    },
    version: {
      type: Number,
      default: 1,
      min: [1, 'Phiên bản phải >= 1.'],
    },
    value: {
      type: Number,
      required: [true, 'Giá trị hợp đồng là bắt buộc.'],
      min: [0, 'Giá trị hợp đồng không được âm.'],
    },
    startDate: {
      type: Date,
      required: [true, 'Ngày bắt đầu là bắt buộc.'],
    },
    endDate: {
      type: Date,
      required: [true, 'Ngày kết thúc là bắt buộc.'],
      validate: {
        validator(val) {
          if (!this.startDate || !val) return true;
          return val > this.startDate;
        },
        message: 'Ngày kết thúc phải lớn hơn ngày bắt đầu.',
      },
    },
    status: {
      type: String,
      enum: {
        values: CONTRACT_STATUSES,
        message: 'Trạng thái hợp đồng không hợp lệ.',
      },
      default: 'DRAFT',
    },
    termsSummary: {
      type: String,
      default: '',
      trim: true,
      maxlength: [5000, 'Tóm tắt điều khoản không vượt quá 5000 ký tự.'],
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Lý do từ chối không vượt quá 1000 ký tự.'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Người tạo là bắt buộc.'],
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

contractSchema.index({ partnerId: 1, status: 1 });
contractSchema.index({ assignedStaffId: 1, status: 1 });
contractSchema.index({ status: 1, endDate: 1 });

const Contract = mongoose.model('Contract', contractSchema, 'contracts');

module.exports = { Contract, CONTRACT_STATUSES };
