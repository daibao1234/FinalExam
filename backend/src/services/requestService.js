const { Contract } = require('../models/Contract');
const {
  ContractRequest,
  REQUEST_STATUSES,
  REQUEST_TYPES,
} = require('../models/ContractRequest');
const { badRequest, conflict, forbidden, notFound } = require('../utils/errors');
const {
  assertValidObjectId,
  parseDate,
  parsePagination,
  requireNonEmptyString,
} = require('../utils/validators');
const {
  assertCanAccessContract,
  buildScopeFilter,
  computeStatusByEndDate,
} = require('./contractService');

async function getScopedContractIds(user) {
  if (user.role === 'ADMIN') return null;
  const scope = await buildScopeFilter(user);
  const contracts = await Contract.find(scope).select('_id').lean();
  return contracts.map((c) => c._id);
}

async function listRequests(user, query = {}) {
  const filter = {};

  if (query.status) {
    const status = String(query.status).trim().toUpperCase();
    if (!REQUEST_STATUSES.includes(status)) {
      throw badRequest('INVALID_STATUS', 'Trạng thái yêu cầu không hợp lệ.');
    }
    filter.status = status;
  }

  if (query.requestType) {
    const requestType = String(query.requestType).trim().toUpperCase();
    if (!REQUEST_TYPES.includes(requestType)) {
      throw badRequest('INVALID_REQUEST_TYPE', 'Loại yêu cầu không hợp lệ.');
    }
    filter.requestType = requestType;
  }

  if (query.contractId) {
    assertValidObjectId(query.contractId, 'contractId');
    const contract = await Contract.findById(query.contractId);
    if (!contract) {
      throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng.');
    }
    await assertCanAccessContract(user, contract);
    filter.contractId = contract._id;
  } else {
    const scopedIds = await getScopedContractIds(user);
    if (scopedIds !== null) {
      filter.contractId = { $in: scopedIds };
    }
  }

  const { page, limit, skip } = parsePagination(query);

  const [items, total] = await Promise.all([
    ContractRequest.find(filter)
      .populate({
        path: 'contractId',
        select: 'contractCode title status endDate version partnerId assignedStaffId',
        populate: { path: 'partnerId', select: 'companyName customerUserId assignedStaffId' },
      })
      .populate('requestedBy', 'name email role')
      .populate('reviewedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ContractRequest.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

async function getRequestById(user, id) {
  assertValidObjectId(id, 'ID yêu cầu');

  const request = await ContractRequest.findById(id)
    .populate({
      path: 'contractId',
      select: 'contractCode title status endDate version partnerId assignedStaffId',
      populate: { path: 'partnerId', select: 'companyName customerUserId assignedStaffId' },
    })
    .populate('requestedBy', 'name email role')
    .populate('reviewedBy', 'name email role');

  if (!request) {
    throw notFound('REQUEST_NOT_FOUND', 'Không tìm thấy yêu cầu.');
  }

  if (request.contractId) {
    await assertCanAccessContract(user, request.contractId);
  } else if (user.role !== 'ADMIN') {
    throw forbidden();
  }

  return request;
}

async function createRequest(user, payload) {
  if (!['STAFF', 'CUSTOMER'].includes(user.role)) {
    throw forbidden('ROLE_FORBIDDEN', 'Quản trị viên không gửi yêu cầu thay đổi hợp đồng.');
  }

  assertValidObjectId(payload.contractId, 'contractId');
  const contract = await Contract.findById(payload.contractId);
  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng.');
  }

  await assertCanAccessContract(user, contract);

  const requestType = requireNonEmptyString(payload.requestType, 'Loại yêu cầu').toUpperCase();
  if (!REQUEST_TYPES.includes(requestType)) {
    throw badRequest('INVALID_REQUEST_TYPE', 'Loại yêu cầu phải là RENEW, AMENDMENT hoặc TERMINATE.');
  }

  if (user.role === 'STAFF' && requestType === 'TERMINATE') {
    throw forbidden(
      'STAFF_TERMINATE_FORBIDDEN',
      'Nhân viên chỉ được gửi đề nghị gia hạn (RENEW) hoặc điều chỉnh (AMENDMENT).'
    );
  }

  const allowedContractStatuses =
    requestType === 'RENEW' ? ['ACTIVE', 'EXPIRING_SOON', 'EXPIRED'] : ['ACTIVE', 'EXPIRING_SOON'];

  if (!allowedContractStatuses.includes(contract.status)) {
    throw conflict(
      'INVALID_CONTRACT_STATUS',
      `Không thể gửi yêu cầu ${requestType} cho hợp đồng đang ở trạng thái ${contract.status}.`
    );
  }

  let proposedEndDate = null;
  if (requestType === 'RENEW') {
    if (!payload.proposedEndDate) {
      throw badRequest('MISSING_PROPOSED_END_DATE', 'Yêu cầu gia hạn bắt buộc có ngày kết thúc đề xuất.');
    }
    proposedEndDate = parseDate(payload.proposedEndDate, 'Ngày kết thúc đề xuất');
    if (proposedEndDate <= contract.endDate) {
      throw badRequest(
        'INVALID_PROPOSED_END_DATE',
        'Ngày kết thúc đề xuất phải lớn hơn ngày hết hạn hiện tại của hợp đồng.'
      );
    }
  }

  const reason = requireNonEmptyString(payload.reason, 'Lý do/nội dung đề nghị');

  // Kiểm tra sớm để trả lỗi rõ ràng; Unique Partial Index ở DB vẫn chặn race condition
  const existingPending = await ContractRequest.findOne({
    contractId: contract._id,
    status: 'PENDING',
  }).lean();
  if (existingPending) {
    throw conflict(
      'PENDING_REQUEST_EXISTS',
      'Hợp đồng này đã có một yêu cầu đang chờ duyệt.'
    );
  }

  const request = await ContractRequest.create({
    contractId: contract._id,
    requestedBy: user._id,
    requesterRole: user.role,
    requestType,
    proposedEndDate,
    reason,
    status: 'PENDING',
  });

  return ContractRequest.findById(request._id)
    .populate({
      path: 'contractId',
      select: 'contractCode title status endDate version partnerId assignedStaffId',
      populate: { path: 'partnerId', select: 'companyName' },
    })
    .populate('requestedBy', 'name email role');
}

async function updateRequest(user, id, payload) {
  assertValidObjectId(id, 'ID yêu cầu');

  const request = await ContractRequest.findById(id);
  if (!request) {
    throw notFound('REQUEST_NOT_FOUND', 'Không tìm thấy yêu cầu.');
  }

  if (String(request.requestedBy) !== String(user._id)) {
    throw forbidden('REQUEST_FORBIDDEN', 'Bạn chỉ có thể chỉnh sửa yêu cầu do chính mình tạo.');
  }

  if (request.status !== 'PENDING') {
    throw conflict(
      'REQUEST_ALREADY_REVIEWED',
      'Không thể chỉnh sửa yêu cầu đã được xét duyệt.'
    );
  }

  const contract = await Contract.findById(request.contractId);
  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng liên quan.');
  }

  if (payload.requestType !== undefined) {
    const requestType = requireNonEmptyString(payload.requestType, 'Loại yêu cầu').toUpperCase();
    if (!REQUEST_TYPES.includes(requestType)) {
      throw badRequest('INVALID_REQUEST_TYPE', 'Loại yêu cầu không hợp lệ.');
    }
    if (user.role === 'STAFF' && requestType === 'TERMINATE') {
      throw forbidden(
        'STAFF_TERMINATE_FORBIDDEN',
        'Nhân viên chỉ được gửi đề nghị gia hạn (RENEW) hoặc điều chỉnh (AMENDMENT).'
      );
    }
    request.requestType = requestType;
  }

  if (request.requestType === 'RENEW') {
    if (payload.proposedEndDate !== undefined) {
      const nextDate = parseDate(payload.proposedEndDate, 'Ngày kết thúc đề xuất');
      if (nextDate <= contract.endDate) {
        throw badRequest(
          'INVALID_PROPOSED_END_DATE',
          'Ngày kết thúc đề xuất phải lớn hơn ngày hết hạn hiện tại của hợp đồng.'
        );
      }
      request.proposedEndDate = nextDate;
    } else if (!request.proposedEndDate) {
      throw badRequest('MISSING_PROPOSED_END_DATE', 'Yêu cầu gia hạn bắt buộc có ngày kết thúc đề xuất.');
    }
  } else {
    request.proposedEndDate = null;
  }

  if (payload.reason !== undefined) {
    request.reason = requireNonEmptyString(payload.reason, 'Lý do/nội dung đề nghị');
  }

  await request.save();

  return ContractRequest.findById(request._id)
    .populate({
      path: 'contractId',
      select: 'contractCode title status endDate version partnerId assignedStaffId',
      populate: { path: 'partnerId', select: 'companyName' },
    })
    .populate('requestedBy', 'name email role');
}

async function deleteRequest(user, id) {
  assertValidObjectId(id, 'ID yêu cầu');

  const request = await ContractRequest.findById(id);
  if (!request) {
    throw notFound('REQUEST_NOT_FOUND', 'Không tìm thấy yêu cầu.');
  }

  if (String(request.requestedBy) !== String(user._id)) {
    throw forbidden('REQUEST_FORBIDDEN', 'Bạn chỉ có thể xóa yêu cầu do chính mình tạo.');
  }

  if (request.status !== 'PENDING') {
    throw conflict(
      'REQUEST_ALREADY_REVIEWED',
      'Không thể xóa yêu cầu đã được xét duyệt.'
    );
  }

  await ContractRequest.deleteOne({ _id: request._id });
}

async function reviewRequest(adminUser, id, payload = {}) {
  assertValidObjectId(id, 'ID yêu cầu');

  const decision = requireNonEmptyString(payload.decision, 'Quyết định xét duyệt').toUpperCase();
  if (!['APPROVED', 'REJECTED'].includes(decision)) {
    throw badRequest('INVALID_DECISION', 'Quyết định xét duyệt phải là APPROVED hoặc REJECTED.');
  }

  const reviewNote = typeof payload.reviewNote === 'string' ? payload.reviewNote.trim() : '';
  if (decision === 'REJECTED' && !reviewNote) {
    throw badRequest('MISSING_REVIEW_NOTE', 'Vui lòng nhập lý do từ chối (reviewNote).');
  }

  const request = await ContractRequest.findById(id);
  if (!request) {
    throw notFound('REQUEST_NOT_FOUND', 'Không tìm thấy yêu cầu.');
  }

  if (request.status !== 'PENDING') {
    throw conflict('REQUEST_ALREADY_REVIEWED', 'Yêu cầu này đã được xét duyệt trước đó.');
  }

  const contract = await Contract.findById(request.contractId);
  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng liên quan.');
  }

  request.status = decision;
  request.reviewNote = reviewNote;
  request.reviewedBy = adminUser._id;
  request.reviewedAt = new Date();
  await request.save();

  if (decision === 'APPROVED') {
    contract.version = (contract.version || 1) + 1;

    if (request.requestType === 'RENEW' && request.proposedEndDate) {
      contract.endDate = request.proposedEndDate;
      contract.status = computeStatusByEndDate(request.proposedEndDate);
    } else if (request.requestType === 'AMENDMENT') {
      const stamp = new Date().toISOString().slice(0, 10);
      const amendmentLine = `[v${contract.version} - ${stamp}] Điều chỉnh: ${request.reason}`;
      contract.termsSummary = contract.termsSummary
        ? `${contract.termsSummary}\n${amendmentLine}`
        : amendmentLine;
    } else if (request.requestType === 'TERMINATE') {
      contract.status = 'TERMINATED';
    }

    await contract.save();
  }

  return ContractRequest.findById(request._id)
    .populate({
      path: 'contractId',
      select: 'contractCode title status endDate version termsSummary partnerId assignedStaffId',
      populate: { path: 'partnerId', select: 'companyName' },
    })
    .populate('requestedBy', 'name email role')
    .populate('reviewedBy', 'name email role');
}

module.exports = {
  listRequests,
  getRequestById,
  createRequest,
  updateRequest,
  deleteRequest,
  reviewRequest,
};
