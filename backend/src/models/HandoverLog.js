const mongoose = require('mongoose');
const { isValidHttpUrl } = require('../utils/validators');

const HANDOVER_STATUSES = ['IN_PROGRESS', 'SUBMITTED', 'CONFIRMED_BY_CUSTOMER'];

const handoverLogSchema = new mongoose.Schema(
  {
    contractId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contract',
      required: [true, 'Hợp đồng liên quan là bắt buộc.'],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Người cập nhật là bắt buộc.'],
    },
    milestoneTitle: {
      type: String,
      required: [true, 'Tên mốc bàn giao là bắt buộc.'],
      trim: true,
      maxlength: [200, 'Tên mốc bàn giao không vượt quá 200 ký tự.'],
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: [2000, 'Ghi chú không vượt quá 2000 ký tự.'],
    },
    evidenceUrl: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator(val) {
          if (!val) return true;
          return isValidHttpUrl(val);
        },
        message: 'URL minh chứng phải bắt đầu bằng http:// hoặc https://.',
      },
    },
    status: {
      type: String,
      enum: {
        values: HANDOVER_STATUSES,
        message: 'Trạng thái bàn giao không hợp lệ.',
      },
      default: 'IN_PROGRESS',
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

handoverLogSchema.index({ contractId: 1, createdAt: -1 });

const HandoverLog = mongoose.model('HandoverLog', handoverLogSchema, 'handoverlogs');

module.exports = { HandoverLog, HANDOVER_STATUSES };
