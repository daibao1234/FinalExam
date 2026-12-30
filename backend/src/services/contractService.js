const { env } = require('../config/env');
const { Contract, CONTRACT_STATUSES } = require('../models/Contract');
const { Partner } = require('../models/Partner');
const { ContractRequest } = require('../models/ContractRequest');
const { HandoverLog } = require('../models/HandoverLog');
const { badRequest, conflict, forbidden, notFound } = require('../utils/errors');
const {
  assertValidObjectId,
  escapeRegex,
  parseDate,
  parsePagination,
  requireNonEmptyString,
} = require('../utils/validators');

const DAY_MS = 24 * 60 * 60 * 1000;

function computeStatusByEndDate(endDate, referenceNow = new Date()) {
  const end = new Date(endDate).getTime();
  const now = referenceNow.getTime();
  const threshold = now + env.expiringSoonDays * DAY_MS;

  if (end < now) return 'EXPIRED';
  if (end <= threshold) return 'EXPIRING_SOON';
  return 'ACTIVE';
}

async function syncExpiryStatuses() {
  const now = new Date();
  const soonThreshold = new Date(now.getTime() + env.expiringSoonDays * DAY_MS);

  await Promise.all([
    Contract.updateMany(
      { status: { $in: ['ACTIVE', 'EXPIRING_SOON'] }, endDate: { $lt: now } },
      { $set: { status: 'EXPIRED' } }
    ),
    Contract.updateMany(
      { status: 'ACTIVE', endDate: { $gte: now, $lte: soonThreshold } },
      { $set: { status: 'EXPIRING_SOON' } }
    ),
    Contract.updateMany(
      { status: 'EXPIRING_SOON', endDate: { $gt: soonThreshold } },
      { $set: { status: 'ACTIVE' } }
    ),
  ]);
}

async function getCustomerPartnerIds(customerUserId) {
  const partners = await Partner.find({ customerUserId }).select('_id').lean();
  return partners.map((p) => p._id);
}

async function buildScopeFilter(user) {
  if (user.role === 'ADMIN') return {};
  if (user.role === 'STAFF') return { assignedStaffId: user._id };
  const partnerIds = await getCustomerPartnerIds(user._id);
  return { partnerId: { $in: partnerIds } };
}

async function assertCanAccessContract(user, contract, { write = false } = {}) {
  if (user.role === 'ADMIN') return;

  if (user.role === 'STAFF') {
    const staffId = contract.assignedStaffId?._id || contract.assignedStaffId;
    if (String(staffId) !== String(user._id)) {
      throw forbidden('CONTRACT_FORBIDDEN', 'Bạn không phụ trách hợp đồng này.');
    }
    return;
  }

  // CUSTOMER
  if (write) {
    throw forbidden('ROLE_FORBIDDEN', 'Khách hàng không có quyền chỉnh sửa hợp đồng.');
  }

  const partnerObj = contract.partnerId?._id ? contract.partnerId : null;
  let customerUserId = partnerObj?.customerUserId;

  if (!customerUserId) {
    const partner = await Partner.findById(contract.partnerId).select('customerUserId').lean();
    customerUserId = partner?.customerUserId;
  }

  if (!customerUserId || String(customerUserId) !== String(user._id)) {
    throw forbidden('CONTRACT_FORBIDDEN', 'Bạn không có quyền xem hợp đồng của đối tác khác.');
  }
}

async function listContracts(user, query = {}) {
  await syncExpiryStatuses();

  const scope = await buildScopeFilter(user);
  const filter = { ...scope };

  if (query.status) {
    const statuses = String(query.status)
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    const invalid = statuses.filter((s) => !CONTRACT_STATUSES.includes(s));
    if (invalid.length > 0) {
      throw badRequest('INVALID_STATUS', `Trạng thái không hợp lệ: ${invalid.join(', ')}`);
    }
    filter.status = statuses.length === 1 ? statuses[0] : { $in: statuses };
  }

  if (query.partnerId) {
    assertValidObjectId(query.partnerId, 'partnerId');
    filter.partnerId = query.partnerId;
  }

  if (query.q && String(query.q).trim()) {
    const regex = new RegExp(escapeRegex(String(query.q).trim()), 'i');
    filter.$or = [{ contractCode: regex }, { title: regex }];
  }

  const { page, limit, skip } = parsePagination(query);

  const [items, total] = await Promise.all([
    Contract.find(filter)
      .populate('partnerId', 'companyName taxCode contactPerson email phone customerUserId assignedStaffId')
      .populate('assignedStaffId', 'name email role')
      .populate('createdBy', 'name email role')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    Contract.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

async function getContractById(user, id) {
  assertValidObjectId(id, 'ID hợp đồng');
  await syncExpiryStatuses();

  const contract = await Contract.findById(id)
    .populate('partnerId', 'companyName taxCode contactPerson email phone customerUserId assignedStaffId')
    .populate('assignedStaffId', 'name email role')
    .populate('createdBy', 'name email role');

  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng.');
  }

  await assertCanAccessContract(user, contract);

  const [handovers, pendingRequest, requests] = await Promise.all([
    HandoverLog.find({ contractId: contract._id })
      .populate('updatedBy', 'name email role')
      .sort({ createdAt: -1 }),
    ContractRequest.findOne({ contractId: contract._id, status: 'PENDING' })
      .populate('requestedBy', 'name email role'),
    ContractRequest.find({ contractId: contract._id })
      .populate('requestedBy', 'name email role')
      .populate('reviewedBy', 'name email role')
      .sort({ createdAt: -1 }),
  ]);

  return {
    ...contract.toJSON(),
    handovers,
    pendingRequest,
    requests,
  };
}

async function createContract(user, payload) {
  const contractCode = requireNonEmptyString(payload.contractCode, 'Mã hợp đồng').toUpperCase();
  const title = requireNonEmptyString(payload.title, 'Tiêu đề hợp đồng');
  assertValidObjectId(payload.partnerId, 'partnerId');

  const partner = await Partner.findById(payload.partnerId);
  if (!partner) {
    throw notFound('PARTNER_NOT_FOUND', 'Không tìm thấy đối tác.');
  }

  if (user.role === 'STAFF' && String(partner.assignedStaffId) !== String(user._id)) {
    throw forbidden('PARTNER_FORBIDDEN', 'Bạn chỉ được tạo hợp đồng cho đối tác mình phụ trách.');
  }

  const value = Number(payload.value);
  if (Number.isNaN(value) || value < 0) {
    throw badRequest('INVALID_VALUE', 'Giá trị hợp đồng phải là số không âm.');
  }

  const startDate = parseDate(payload.startDate, 'Ngày bắt đầu');
  const endDate = parseDate(payload.endDate, 'Ngày kết thúc');
  if (endDate <= startDate) {
    throw badRequest('INVALID_DATE_RANGE', 'Ngày kết thúc phải lớn hơn ngày bắt đầu.');
  }

  // Luôn gán assignedStaffId theo đối tác hoặc tài khoản Staff (không tin giá trị giả mạo từ Staff)
  const assignedStaffId =
    user.role === 'ADMIN' && payload.assignedStaffId
      ? (assertValidObjectId(payload.assignedStaffId, 'assignedStaffId'), payload.assignedStaffId)
      : partner.assignedStaffId;

  const termsSummary = typeof payload.termsSummary === 'string' ? payload.termsSummary.trim() : '';

  const contract = await Contract.create({
    contractCode,
    title,
    partnerId: partner._id,
    assignedStaffId,
    version: 1,
    value,
    startDate,
    endDate,
    status: 'DRAFT',
    termsSummary,
    rejectionReason: '',
    createdBy: user._id,
  });

  return Contract.findById(contract._id)
    .populate('partnerId', 'companyName taxCode contactPerson email phone customerUserId assignedStaffId')
    .populate('assignedStaffId', 'name email role')
    .populate('createdBy', 'name email role');
}

async function updateContract(user, id, payload) {
  assertValidObjectId(id, 'ID hợp đồng');

  const contract = await Contract.findById(id);
  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng.');
  }

  await assertCanAccessContract(user, contract, { write: true });

  if (contract.status !== 'DRAFT') {
    throw conflict(
      'CONTRACT_NOT_DRAFT',
      'Chỉ có thể chỉnh sửa hợp đồng đang ở trạng thái bản nháp (DRAFT).'
    );
  }

  if (payload.contractCode !== undefined) {
    contract.contractCode = requireNonEmptyString(payload.contractCode, 'Mã hợp đồng').toUpperCase();
  }
  if (payload.title !== undefined) {
    contract.title = requireNonEmptyString(payload.title, 'Tiêu đề hợp đồng');
  }
  if (payload.partnerId !== undefined) {
    assertValidObjectId(payload.partnerId, 'partnerId');
    const partner = await Partner.findById(payload.partnerId);
    if (!partner) {
      throw notFound('PARTNER_NOT_FOUND', 'Không tìm thấy đối tác.');
    }
    if (user.role === 'STAFF' && String(partner.assignedStaffId) !== String(user._id)) {
      throw forbidden('PARTNER_FORBIDDEN', 'Bạn chỉ được gán đối tác mình phụ trách.');
    }
    contract.partnerId = partner._id;
    contract.assignedStaffId = partner.assignedStaffId;
  }
  if (payload.value !== undefined) {
    const value = Number(payload.value);
    if (Number.isNaN(value) || value < 0) {
      throw badRequest('INVALID_VALUE', 'Giá trị hợp đồng phải là số không âm.');
    }
    contract.value = value;
  }
  if (payload.startDate !== undefined) {
    contract.startDate = parseDate(payload.startDate, 'Ngày bắt đầu');
  }
  if (payload.endDate !== undefined) {
    contract.endDate = parseDate(payload.endDate, 'Ngày kết thúc');
  }
  if (contract.endDate <= contract.startDate) {
    throw badRequest('INVALID_DATE_RANGE', 'Ngày kết thúc phải lớn hơn ngày bắt đầu.');
  }
  if (payload.termsSummary !== undefined) {
    contract.termsSummary = String(payload.termsSummary || '').trim();
  }

  await contract.save();

  return Contract.findById(contract._id)
    .populate('partnerId', 'companyName taxCode contactPerson email phone customerUserId assignedStaffId')
    .populate('assignedStaffId', 'name email role')
    .populate('createdBy', 'name email role');
}

async function deleteContract(user, id) {
  assertValidObjectId(id, 'ID hợp đồng');

  const contract = await Contract.findById(id);
  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng.');
  }

  await assertCanAccessContract(user, contract, { write: true });

  if (contract.status !== 'DRAFT') {
    throw conflict(
      'CONTRACT_NOT_DRAFT',
      'Không thể xóa hợp đồng đã qua trạng thái bản nháp (DRAFT).'
    );
  }

  await Promise.all([
    HandoverLog.deleteMany({ contractId: contract._id }),
    ContractRequest.deleteMany({ contractId: contract._id }),
    Contract.deleteOne({ _id: contract._id }),
  ]);
}

async function submitContract(user, id) {
  assertValidObjectId(id, 'ID hợp đồng');

  const contract = await Contract.findById(id);
  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng.');
  }

  await assertCanAccessContract(user, contract, { write: true });

  if (contract.status !== 'DRAFT') {
    throw conflict(
      'INVALID_STATUS_TRANSITION',
      'Chỉ có thể trình duyệt hợp đồng đang ở trạng thái DRAFT.'
    );
  }

  contract.status = 'PENDING_APPROVAL';
  contract.rejectionReason = '';
  await contract.save();

  return Contract.findById(contract._id)
    .populate('partnerId', 'companyName taxCode contactPerson email phone customerUserId assignedStaffId')
    .populate('assignedStaffId', 'name email role')
    .populate('createdBy', 'name email role');
}

async function approveContract(id) {
  assertValidObjectId(id, 'ID hợp đồng');

  const contract = await Contract.findById(id);
  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng.');
  }

  if (contract.status !== 'PENDING_APPROVAL') {
    throw conflict(
      'INVALID_STATUS_TRANSITION',
      'Chỉ có thể phê duyệt hợp đồng đang ở trạng thái PENDING_APPROVAL.'
    );
  }

  contract.status = computeStatusByEndDate(contract.endDate);
  contract.rejectionReason = '';
  await contract.save();

  return Contract.findById(contract._id)
    .populate('partnerId', 'companyName taxCode contactPerson email phone customerUserId assignedStaffId')
    .populate('assignedStaffId', 'name email role')
    .populate('createdBy', 'name email role');
}

async function rejectContract(id, payload = {}) {
  assertValidObjectId(id, 'ID hợp đồng');
  const reviewNote = requireNonEmptyString(payload.reviewNote || payload.reason, 'Lý do từ chối');

  const contract = await Contract.findById(id);
  if (!contract) {
    throw notFound('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng.');
  }

  if (contract.status !== 'PENDING_APPROVAL') {
    throw conflict(
      'INVALID_STATUS_TRANSITION',
      'Chỉ có thể từ chối hợp đồng đang ở trạng thái PENDING_APPROVAL.'
    );
  }

  contract.status = 'DRAFT';
  contract.rejectionReason = reviewNote;
  await contract.save();

  return Contract.findById(contract._id)
    .populate('partnerId', 'companyName taxCode contactPerson email phone customerUserId assignedStaffId')
    .populate('assignedStaffId', 'name email role')
    .populate('createdBy', 'name email role');
}

module.exports = {
  computeStatusByEndDate,
  syncExpiryStatuses,
  buildScopeFilter,
  assertCanAccessContract,
  listContracts,
  getContractById,
  createContract,
  updateContract,
  deleteContract,
  submitContract,
  approveContract,
  rejectContract,
};
