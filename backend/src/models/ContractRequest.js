const mongoose = require('mongoose');

const REQUEST_TYPES = ['RENEW', 'AMENDMENT', 'TERMINATE'];
const REQUEST_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];
const REQUESTER_ROLES = ['STAFF', 'CUSTOMER'];

const contractRequestSchema = new mongoose.Schema(
  {
    contractId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contract',
      required: [true, 'Hợp đồng liên quan là bắt buộc.'],
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Người gửi yêu cầu là bắt buộc.'],
    },
    requesterRole: {
      type: String,
      enum: {
        values: REQUESTER_ROLES,
        message: 'Vai trò người gửi không hợp lệ.',
      },
      required: [true, 'Vai trò người gửi là bắt buộc.'],
    },
    requestType: {
      type: String,
      enum: {
        values: REQUEST_TYPES,
        message: 'Loại yêu cầu không hợp lệ.',
      },
      required: [true, 'Loại yêu cầu là bắt buộc.'],
    },
    proposedEndDate: {
      type: Date,
      default: null,
    },
    reason: {
      type: String,
      required: [true, 'Lý do/nội dung đề nghị là bắt buộc.'],
      trim: true,
      maxlength: [2000, 'Nội dung đề nghị không vượt quá 2000 ký tự.'],
    },
    status: {
      type: String,
      enum: {
        values: REQUEST_STATUSES,
        message: 'Trạng thái yêu cầu không hợp lệ.',
      },
      default: 'PENDING',
    },
    reviewNote: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Ghi chú xét duyệt không vượt quá 1000 ký tự.'],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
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

// Unique Partial Index: mỗi hợp đồng chỉ có tối đa 1 yêu cầu PENDING tại một thời điểm
contractRequestSchema.index(
  { contractId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'PENDING' },
    name: 'unique_pending_request_per_contract',
  }
);

contractRequestSchema.index({ requestedBy: 1, status: 1 });
contractRequestSchema.index({ status: 1, createdAt: -1 });

const ContractRequest = mongoose.model(
  'ContractRequest',
  contractRequestSchema,
  'contractrequests'
);

module.exports = {
  ContractRequest,
  REQUEST_TYPES,
  REQUEST_STATUSES,
  REQUESTER_ROLES,
};
