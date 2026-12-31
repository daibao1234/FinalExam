const { Partner } = require('../models/Partner');
const { Contract } = require('../models/Contract');
const { User } = require('../models/User');
const {
  asyncHandler,
  badRequest,
  conflict,
  notFound,
} = require('../utils/errors');
const {
  assertValidObjectId,
  isValidEmail,
  requireNonEmptyString,
} = require('../utils/validators');
const { sendNoContent, sendSuccess } = require('../utils/dto');

async function validatePartnerUsers(customerUserId, assignedStaffId) {
  assertValidObjectId(customerUserId, 'customerUserId');
  assertValidObjectId(assignedStaffId, 'assignedStaffId');

  const [customer, staff] = await Promise.all([
    User.findById(customerUserId).select('role name').lean(),
    User.findById(assignedStaffId).select('role name').lean(),
  ]);

  if (!customer || customer.role !== 'CUSTOMER') {
    throw badRequest('INVALID_CUSTOMER_USER', 'customerUserId phải là tài khoản có vai trò CUSTOMER.');
  }
  if (!staff || staff.role !== 'STAFF') {
    throw badRequest('INVALID_STAFF_USER', 'assignedStaffId phải là tài khoản có vai trò STAFF.');
  }
}

const listPartners = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'STAFF') {
    filter.assignedStaffId = req.user._id;
  } else if (req.user.role === 'CUSTOMER') {
    filter.customerUserId = req.user._id;
  }

  const partners = await Partner.find(filter)
    .populate('customerUserId', 'name email role isActive')
    .populate('assignedStaffId', 'name email role isActive')
    .sort({ createdAt: -1 });

  const partnerIds = partners.map((p) => p._id);
  const statsAgg =
    partnerIds.length > 0
      ? await Contract.aggregate([
          { $match: { partnerId: { $in: partnerIds } } },
          {
            $group: {
              _id: '$partnerId',
              contractCount: { $sum: 1 },
              totalContractValue: { $sum: '$value' },
              activeContractCount: {
                $sum: {
                  $cond: [{ $in: ['$status', ['ACTIVE', 'EXPIRING_SOON']] }, 1, 0],
                },
              },
            },
          },
        ])
      : [];

  const statsMap = new Map(statsAgg.map((row) => [String(row._id), row]));
  const enriched = partners.map((p) => {
    const obj = p.toJSON();
    const s = statsMap.get(String(p._id));
    return {
      ...obj,
      contractCount: s?.contractCount || 0,
      activeContractCount: s?.activeContractCount || 0,
      totalContractValue: s?.totalContractValue || 0,
    };
  });

  return sendSuccess(res, enriched);
});

const createPartner = asyncHandler(async (req, res) => {
  const companyName = requireNonEmptyString(req.body.companyName, 'Tên công ty đối tác');
  const taxCode = requireNonEmptyString(req.body.taxCode, 'Mã số thuế');
  const contactPerson = requireNonEmptyString(req.body.contactPerson, 'Người liên hệ');
  const phone = requireNonEmptyString(req.body.phone, 'Số điện thoại');
  const email = requireNonEmptyString(req.body.email, 'Email đối tác').toLowerCase();

  if (!isValidEmail(email)) {
    throw badRequest('INVALID_EMAIL', 'Email đối tác không đúng định dạng.');
  }

  await validatePartnerUsers(req.body.customerUserId, req.body.assignedStaffId);

  const partner = await Partner.create({
    companyName,
    taxCode,
    contactPerson,
    phone,
    email,
    customerUserId: req.body.customerUserId,
    assignedStaffId: req.body.assignedStaffId,
  });

  const populated = await Partner.findById(partner._id)
    .populate('customerUserId', 'name email role isActive')
    .populate('assignedStaffId', 'name email role isActive');

  return sendSuccess(res, populated, 201);
});

const updatePartner = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'ID đối tác');

  const partner = await Partner.findById(req.params.id);
  if (!partner) {
    throw notFound('PARTNER_NOT_FOUND', 'Không tìm thấy đối tác.');
  }

  if (req.body.companyName !== undefined) {
    partner.companyName = requireNonEmptyString(req.body.companyName, 'Tên công ty đối tác');
  }
  if (req.body.taxCode !== undefined) {
    partner.taxCode = requireNonEmptyString(req.body.taxCode, 'Mã số thuế');
  }
  if (req.body.contactPerson !== undefined) {
    partner.contactPerson = requireNonEmptyString(req.body.contactPerson, 'Người liên hệ');
  }
  if (req.body.phone !== undefined) {
    partner.phone = requireNonEmptyString(req.body.phone, 'Số điện thoại');
  }
  if (req.body.email !== undefined) {
    const email = requireNonEmptyString(req.body.email, 'Email đối tác').toLowerCase();
    if (!isValidEmail(email)) {
      throw badRequest('INVALID_EMAIL', 'Email đối tác không đúng định dạng.');
    }
    partner.email = email;
  }

  const nextCustomerId = req.body.customerUserId || partner.customerUserId;
  const nextStaffId = req.body.assignedStaffId || partner.assignedStaffId;
  if (req.body.customerUserId !== undefined || req.body.assignedStaffId !== undefined) {
    await validatePartnerUsers(nextCustomerId, nextStaffId);
    partner.customerUserId = nextCustomerId;
    partner.assignedStaffId = nextStaffId;
  }

  await partner.save();

  const populated = await Partner.findById(partner._id)
    .populate('customerUserId', 'name email role isActive')
    .populate('assignedStaffId', 'name email role isActive');

  return sendSuccess(res, populated);
});

const deletePartner = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'ID đối tác');

  const partner = await Partner.findById(req.params.id);
  if (!partner) {
    throw notFound('PARTNER_NOT_FOUND', 'Không tìm thấy đối tác.');
  }

  const contractCount = await Contract.countDocuments({ partnerId: partner._id });
  if (contractCount > 0) {
    throw conflict(
      'PARTNER_HAS_CONTRACTS',
      `Không thể xóa đối tác vì đang có ${contractCount} hợp đồng liên quan.`
    );
  }

  await Partner.deleteOne({ _id: partner._id });
  return sendNoContent(res);
});

module.exports = {
  listPartners,
  createPartner,
  updatePartner,
  deletePartner,
};
