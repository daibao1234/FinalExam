const { Contract } = require('../models/Contract');
const { HandoverLog, HANDOVER_STATUSES } = require('../models/HandoverLog');
const { badRequest, conflict, forbidden, notFound } = require('../utils/errors');
const {
  assertValidObjectId,
  isValidHttpUrl,
  requireNonEmptyString,
} = require('../utils/validators');
const { assertCanAccessContract } = require('./contractService');

async function listHandoversByContract(user, contractId) {
  assertValidObjectId(contractId, 'ID hợp đồng');

  const contract = await Contract.findById(contractId);
  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng.');
  }

  await assertCanAccessContract(user, contract);

  return HandoverLog.find({ contractId: contract._id })
    .populate('updatedBy', 'name email role')
    .sort({ createdAt: -1 });
}

async function createHandover(user, contractId, payload) {
  if (!['ADMIN', 'STAFF'].includes(user.role)) {
    throw forbidden('ROLE_FORBIDDEN', 'Chỉ Admin hoặc Nhân viên phụ trách mới được tạo mốc bàn giao.');
  }

  assertValidObjectId(contractId, 'ID hợp đồng');
  const contract = await Contract.findById(contractId);
  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng.');
  }

  await assertCanAccessContract(user, contract, { write: true });

  const milestoneTitle = requireNonEmptyString(payload.milestoneTitle, 'Tên mốc bàn giao');
  const note = typeof payload.note === 'string' ? payload.note.trim() : '';
  const evidenceUrl = typeof payload.evidenceUrl === 'string' ? payload.evidenceUrl.trim() : '';

  if (evidenceUrl && !isValidHttpUrl(evidenceUrl)) {
    throw badRequest('INVALID_URL', 'URL minh chứng phải bắt đầu bằng http:// hoặc https://.');
  }

  const status = payload.status ? String(payload.status).trim().toUpperCase() : 'IN_PROGRESS';
  if (!['IN_PROGRESS', 'SUBMITTED'].includes(status)) {
    throw badRequest(
      'INVALID_HANDOVER_STATUS',
      'Khi tạo mốc bàn giao, trạng thái chỉ có thể là IN_PROGRESS hoặc SUBMITTED.'
    );
  }

  const handover = await HandoverLog.create({
    contractId: contract._id,
    updatedBy: user._id,
    milestoneTitle,
    note,
    evidenceUrl,
    status,
  });

  return HandoverLog.findById(handover._id).populate('updatedBy', 'name email role');
}

async function updateHandover(user, handoverId, payload) {
  assertValidObjectId(handoverId, 'ID nhật ký bàn giao');

  const handover = await HandoverLog.findById(handoverId);
  if (!handover) {
    throw notFound('HANDOVER_NOT_FOUND', 'Không tìm thấy nhật ký bàn giao.');
  }

  const contract = await Contract.findById(handover.contractId);
  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng liên quan.');
  }

  // Kiểm tra quyền sở hữu / IDOR trước
  await assertCanAccessContract(user, contract, { write: false });

  if (user.role === 'CUSTOMER') {
    const requestedStatus = payload.status ? String(payload.status).trim().toUpperCase() : '';
    if (requestedStatus !== 'CONFIRMED_BY_CUSTOMER') {
      throw forbidden(
        'CUSTOMER_HANDOVER_ACTION_ONLY',
        'Khách hàng chỉ được xác nhận bàn giao (CONFIRMED_BY_CUSTOMER).'
      );
    }
    if (handover.status !== 'SUBMITTED') {
      throw conflict(
        'HANDOVER_NOT_SUBMITTED',
        'Chỉ có thể xác nhận các mốc bàn giao đang ở trạng thái SUBMITTED.'
      );
    }
    handover.status = 'CONFIRMED_BY_CUSTOMER';
    handover.updatedBy = user._id;
    await handover.save();
    return HandoverLog.findById(handover._id).populate('updatedBy', 'name email role');
  }

  // ADMIN hoặc STAFF phụ trách
  if (payload.milestoneTitle !== undefined) {
    handover.milestoneTitle = requireNonEmptyString(payload.milestoneTitle, 'Tên mốc bàn giao');
  }
  if (payload.note !== undefined) {
    handover.note = String(payload.note || '').trim();
  }
  if (payload.evidenceUrl !== undefined) {
    const evidenceUrl = String(payload.evidenceUrl || '').trim();
    if (evidenceUrl && !isValidHttpUrl(evidenceUrl)) {
      throw badRequest('INVALID_URL', 'URL minh chứng phải bắt đầu bằng http:// hoặc https://.');
    }
    handover.evidenceUrl = evidenceUrl;
  }
  if (payload.status !== undefined) {
    const nextStatus = String(payload.status).trim().toUpperCase();
    if (!HANDOVER_STATUSES.includes(nextStatus)) {
      throw badRequest('INVALID_HANDOVER_STATUS', 'Trạng thái bàn giao không hợp lệ.');
    }
    if (nextStatus === 'CONFIRMED_BY_CUSTOMER') {
      throw forbidden(
        'CONFIRM_BY_CUSTOMER_ONLY',
        'Chỉ khách hàng mới có quyền xác nhận CONFIRMED_BY_CUSTOMER.'
      );
    }
    handover.status = nextStatus;
  }

  handover.updatedBy = user._id;
  await handover.save();

  return HandoverLog.findById(handover._id).populate('updatedBy', 'name email role');
}

module.exports = {
  listHandoversByContract,
  createHandover,
  updateHandover,
};
