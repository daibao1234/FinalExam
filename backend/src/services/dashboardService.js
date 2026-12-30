const { Contract, CONTRACT_STATUSES } = require('../models/Contract');
const { ContractRequest } = require('../models/ContractRequest');
const { Partner } = require('../models/Partner');
const { HandoverLog } = require('../models/HandoverLog');
const { buildScopeFilter, syncExpiryStatuses } = require('./contractService');

async function getDashboardSummary(user) {
  await syncExpiryStatuses();

  const contractScope = await buildScopeFilter(user);

  const [statusAgg, scopedContractIds, partnerCount] = await Promise.all([
    Contract.aggregate([
      { $match: contractScope },
      { $group: { _id: '$status', count: { $sum: 1 }, totalValue: { $sum: '$value' } } },
    ]),
    Contract.find(contractScope).select('_id').lean(),
    user.role === 'ADMIN'
      ? Partner.countDocuments({})
      : user.role === 'STAFF'
      ? Partner.countDocuments({ assignedStaffId: user._id })
      : Partner.countDocuments({ customerUserId: user._id }),
  ]);

  const byStatus = {};
  CONTRACT_STATUSES.forEach((s) => {
    byStatus[s] = 0;
  });

  let totalContracts = 0;
  let totalValue = 0;
  statusAgg.forEach((row) => {
    byStatus[row._id] = row.count;
    totalContracts += row.count;
    totalValue += row.totalValue || 0;
  });

  const ids = scopedContractIds.map((c) => c._id);

  const [pendingRequestsCount, expiringSoonContracts, submittedHandoversCount] = await Promise.all([
    ContractRequest.countDocuments({
      contractId: { $in: ids },
      status: 'PENDING',
    }),
    Contract.find({
      ...contractScope,
      status: 'EXPIRING_SOON',
    })
      .populate('partnerId', 'companyName')
      .populate('assignedStaffId', 'name email')
      .sort({ endDate: 1 })
      .limit(10),
    HandoverLog.countDocuments({
      contractId: { $in: ids },
      status: 'SUBMITTED',
    }),
  ]);

  return {
    role: user.role,
    kpis: {
      totalContracts,
      totalPartners: partnerCount,
      totalValue,
      pendingApprovalContracts: byStatus.PENDING_APPROVAL,
      expiringSoonContracts: byStatus.EXPIRING_SOON,
      activeContracts: byStatus.ACTIVE,
      pendingRequests: pendingRequestsCount,
      submittedHandovers: submittedHandoversCount,
    },
    byStatus,
    expiringSoonList: expiringSoonContracts,
  };
}

module.exports = { getDashboardSummary };
