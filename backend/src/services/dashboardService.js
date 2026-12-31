const { Contract, CONTRACT_STATUSES } = require('../models/Contract');
const { ContractRequest } = require('../models/ContractRequest');
const { Partner } = require('../models/Partner');
const { HandoverLog } = require('../models/HandoverLog');
const { buildScopeFilter, syncExpiryStatuses } = require('./contractService');

function buildLastSixMonthsBuckets(referenceDate = new Date()) {
  const buckets = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const key = `${year}-${String(month).padStart(2, '0')}`;
    buckets.push({
      key,
      label: `T${month}/${String(year).slice(-2)}`,
      count: 0,
      totalValue: 0,
    });
  }
  return buckets;
}

async function getDashboardSummary(user) {
  await syncExpiryStatuses();

  const contractScope = await buildScopeFilter(user);
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [statusAgg, monthlyAgg, scopedContractIds, partnerCount] = await Promise.all([
    Contract.aggregate([
      { $match: contractScope },
      { $group: { _id: '$status', count: { $sum: 1 }, totalValue: { $sum: '$value' } } },
    ]),
    Contract.aggregate([
      {
        $match: {
          ...contractScope,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
          totalValue: { $sum: '$value' },
        },
      },
    ]),
    Contract.find(contractScope).select('_id').lean(),
    user.role === 'ADMIN'
      ? Partner.countDocuments({})
      : user.role === 'STAFF'
      ? Partner.countDocuments({ assignedStaffId: user._id })
      : Partner.countDocuments({ customerUserId: user._id }),
  ]);

  const byStatus = {};
  const valueByStatus = {};
  CONTRACT_STATUSES.forEach((s) => {
    byStatus[s] = 0;
    valueByStatus[s] = 0;
  });

  let totalContracts = 0;
  let totalValue = 0;
  statusAgg.forEach((row) => {
    byStatus[row._id] = row.count;
    valueByStatus[row._id] = row.totalValue || 0;
    totalContracts += row.count;
    totalValue += row.totalValue || 0;
  });

  const monthlyStats = buildLastSixMonthsBuckets(now);
  const bucketMap = new Map(monthlyStats.map((b) => [b.key, b]));
  monthlyAgg.forEach((row) => {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.count = row.count;
      bucket.totalValue = row.totalValue || 0;
    }
  });

  const ids = scopedContractIds.map((c) => c._id);
  const overdueReqCutoff = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

  const [
    requestAgg,
    handoverAgg,
    expiringSoonContracts,
    pendingApprovalList,
    pendingRequestsList,
    recentContracts,
    recentRequests,
    recentHandovers,
  ] = await Promise.all([
    ContractRequest.aggregate([
      { $match: { contractId: { $in: ids } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    HandoverLog.aggregate([
      { $match: { contractId: { $in: ids } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Contract.find({
      ...contractScope,
      status: 'EXPIRING_SOON',
    })
      .populate('partnerId', 'companyName')
      .populate('assignedStaffId', 'name email')
      .sort({ endDate: 1 })
      .limit(10),
    Contract.find({
      ...contractScope,
      status: 'PENDING_APPROVAL',
    })
      .populate('partnerId', 'companyName')
      .populate('assignedStaffId', 'name email')
      .sort({ updatedAt: -1 })
      .limit(5),
    ContractRequest.find({
      contractId: { $in: ids },
      status: 'PENDING',
    })
      .populate('contractId', 'contractCode title')
      .populate('requestedBy', 'name role')
      .sort({ createdAt: 1 })
      .limit(5),
    Contract.find(contractScope)
      .populate('partnerId', 'companyName')
      .populate('createdBy', 'name role')
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean(),
    ContractRequest.find({ contractId: { $in: ids } })
      .populate('contractId', 'contractCode title')
      .populate('requestedBy', 'name role')
      .populate('reviewedBy', 'name role')
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean(),
    HandoverLog.find({ contractId: { $in: ids } })
      .populate('contractId', 'contractCode title')
      .populate('updatedBy', 'name role')
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const requestStats = { PENDING: 0, APPROVED: 0, REJECTED: 0, total: 0 };
  requestAgg.forEach((row) => {
    if (requestStats[row._id] !== undefined) requestStats[row._id] = row.count;
    requestStats.total += row.count;
  });

  const handoverStats = { IN_PROGRESS: 0, SUBMITTED: 0, CONFIRMED_BY_CUSTOMER: 0, total: 0 };
  handoverAgg.forEach((row) => {
    if (handoverStats[row._id] !== undefined) handoverStats[row._id] = row.count;
    handoverStats.total += row.count;
  });

  // Tổng hợp hoạt động gần đây từ dữ liệu MongoDB thực tế (không tạo dữ liệu giả)
  const activityFeed = [];
  recentContracts.forEach((c) => {
    const isNew = Math.abs(new Date(c.updatedAt) - new Date(c.createdAt)) < 60000;
    let actionLabel = 'Cập nhật hợp đồng';
    if (c.status === 'ACTIVE') actionLabel = 'Hợp đồng đang hiệu lực';
    else if (c.status === 'PENDING_APPROVAL') actionLabel = 'Trình phê duyệt hợp đồng';
    else if (c.status === 'DRAFT' && isNew) actionLabel = 'Tạo mới hợp đồng nháp';
    else if (c.status === 'TERMINATED') actionLabel = 'Thanh lý hợp đồng';

    activityFeed.push({
      type: 'CONTRACT',
      status: c.status,
      title: `${actionLabel} ${c.contractCode}`,
      subtitle: `${c.title} · ${c.partnerId?.companyName || 'Đối tác'}`,
      actor: c.createdBy?.name || 'Hệ thống',
      link: `/contracts/${c._id}`,
      timestamp: c.updatedAt || c.createdAt,
    });
  });

  recentRequests.forEach((r) => {
    const actor = r.status === 'PENDING' ? r.requestedBy?.name : r.reviewedBy?.name || r.requestedBy?.name;
    const prefix =
      r.status === 'APPROVED'
        ? 'Đã duyệt yêu cầu'
        : r.status === 'REJECTED'
        ? 'Đã từ chối yêu cầu'
        : 'Yêu cầu mới';
    activityFeed.push({
      type: 'REQUEST',
      status: r.status,
      title: `${prefix} (${r.requestType}) · ${r.contractId?.contractCode || ''}`,
      subtitle: r.reason,
      actor: actor || 'Người dùng',
      link: r.contractId?._id ? `/contracts/${r.contractId._id}` : '/requests',
      timestamp: r.reviewedAt || r.updatedAt || r.createdAt,
    });
  });

  recentHandovers.forEach((h) => {
    activityFeed.push({
      type: 'HANDOVER',
      status: h.status,
      title: `Bàn giao: ${h.milestoneTitle}`,
      subtitle: `${h.contractId?.contractCode || ''} · ${h.note || 'Cập nhật tiến độ nghiệm thu'}`,
      actor: h.updatedBy?.name || 'Nhân viên',
      link: h.contractId?._id ? `/contracts/${h.contractId._id}` : '/contracts',
      timestamp: h.updatedAt || h.createdAt,
    });
  });

  activityFeed.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  const recentActivities = activityFeed.slice(0, 8);

  // Danh sách cảnh báo thực tế
  const alerts = [];
  expiringSoonContracts.forEach((c) => {
    const daysLeft = Math.max(0, Math.ceil((new Date(c.endDate) - now) / (24 * 60 * 60 * 1000)));
    alerts.push({
      severity: daysLeft <= 7 ? 'danger' : 'warning',
      category: 'EXPIRING_SOON',
      title: `${c.contractCode} sắp hết hạn (còn ${daysLeft} ngày)`,
      subtitle: `${c.title} · ${c.partnerId?.companyName || ''}`,
      link: `/contracts/${c._id}`,
    });
  });

  pendingApprovalList.forEach((c) => {
    alerts.push({
      severity: 'info',
      category: 'PENDING_APPROVAL',
      title: `${c.contractCode} đang chờ phê duyệt`,
      subtitle: `${c.title} · Phụ trách: ${c.assignedStaffId?.name || '—'}`,
      link: `/contracts/${c._id}`,
    });
  });

  pendingRequestsList.forEach((r) => {
    const isOverdue = new Date(r.createdAt) < overdueReqCutoff;
    alerts.push({
      severity: isOverdue ? 'danger' : 'warning',
      category: isOverdue ? 'OVERDUE_REQUEST' : 'PENDING_REQUEST',
      title: `${isOverdue ? 'Yêu cầu quá hạn xử lý' : 'Yêu cầu chờ duyệt'} · ${r.contractId?.contractCode || ''}`,
      subtitle: `${r.requestType} bởi ${r.requestedBy?.name || 'Người dùng'}`,
      link: user.role === 'ADMIN' ? '/requests' : `/contracts/${r.contractId?._id || ''}`,
    });
  });

  return {
    role: user.role,
    kpis: {
      totalContracts,
      totalPartners: partnerCount,
      totalValue,
      pendingApprovalContracts: byStatus.PENDING_APPROVAL,
      expiringSoonContracts: byStatus.EXPIRING_SOON,
      activeContracts: byStatus.ACTIVE,
      expiredContracts: byStatus.EXPIRED,
      terminatedContracts: byStatus.TERMINATED,
      draftContracts: byStatus.DRAFT,
      pendingRequests: requestStats.PENDING,
      submittedHandovers: handoverStats.SUBMITTED,
    },
    byStatus,
    valueByStatus,
    requestStats,
    handoverStats,
    monthlyStats,
    expiringSoonList: expiringSoonContracts,
    pendingApprovalList,
    recentActivities,
    alerts: alerts.slice(0, 10),
  };
}

module.exports = { getDashboardSummary };
