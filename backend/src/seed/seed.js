const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { validateEnv } = require('../config/env');
const { connectDB } = require('../config/db');
const { User } = require('../models/User');
const { Partner } = require('../models/Partner');
const { Contract } = require('../models/Contract');
const { ContractRequest } = require('../models/ContractRequest');
const { HandoverLog } = require('../models/HandoverLog');

const DAY_MS = 24 * 60 * 60 * 1000;

function offsetDays(days) {
  return new Date(Date.now() + days * DAY_MS);
}

async function upsertUser({ name, email, role, passwordHash }) {
  return User.findOneAndUpdate(
    { email: email.toLowerCase() },
    {
      $setOnInsert: {
        name,
        email: email.toLowerCase(),
        role,
        passwordHash,
        isActive: true,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

async function runSeed() {
  validateEnv();
  await connectDB();

  // Đảm bảo Unique Partial Index và các index khác được tạo trên MongoDB Atlas
  await Promise.all([
    User.init(),
    Partner.init(),
    Contract.init(),
    ContractRequest.init(),
    HandoverLog.init(),
  ]);

  const commonPasswordHash = await bcrypt.hash('123456', 10);

  // 1. Seed 5 tài khoản demo (mật khẩu chung: 123456)
  const [admin, staff1, staff2, customer1, customer2] = await Promise.all([
    upsertUser({
      name: 'Quản trị viên Hệ thống',
      email: 'admin@contractdesk.vn',
      role: 'ADMIN',
      passwordHash: commonPasswordHash,
    }),
    upsertUser({
      name: 'Nguyễn Minh Quân (Staff 1)',
      email: 'staff1@contractdesk.vn',
      role: 'STAFF',
      passwordHash: commonPasswordHash,
    }),
    upsertUser({
      name: 'Trần Thu Hà (Staff 2)',
      email: 'staff2@contractdesk.vn',
      role: 'STAFF',
      passwordHash: commonPasswordHash,
    }),
    upsertUser({
      name: 'Lê Hoàng Nam (Sao Việt)',
      email: 'customer1@partner.vn',
      role: 'CUSTOMER',
      passwordHash: commonPasswordHash,
    }),
    upsertUser({
      name: 'Phạm Lan Anh (Minh Phát)',
      email: 'customer2@partner.vn',
      role: 'CUSTOMER',
      passwordHash: commonPasswordHash,
    }),
  ]);

  // 2. Seed 2 Đối tác
  const partner1 = await Partner.findOneAndUpdate(
    { taxCode: '0316543210' },
    {
      $setOnInsert: {
        companyName: 'Công ty TNHH Sao Việt',
        taxCode: '0316543210',
        contactPerson: 'Lê Hoàng Nam',
        phone: '0901234567',
        email: 'contact@saoviet.vn',
        customerUserId: customer1._id,
        assignedStaffId: staff1._id,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  const partner2 = await Partner.findOneAndUpdate(
    { taxCode: '0319876543' },
    {
      $setOnInsert: {
        companyName: 'Công ty CP Minh Phát',
        taxCode: '0319876543',
        contactPerson: 'Phạm Lan Anh',
        phone: '0907654321',
        email: 'contact@minhphat.vn',
        customerUserId: customer2._id,
        assignedStaffId: staff2._id,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  // 3. Seed 4 Hợp đồng đủ trạng thái (ACTIVE, EXPIRING_SOON, PENDING_APPROVAL, DRAFT)
  const contractDefs = [
    {
      contractCode: 'HD-2026-001',
      title: 'Hợp đồng cung cấp & bảo trì hệ thống ERP',
      partnerId: partner1._id,
      assignedStaffId: staff1._id,
      version: 1,
      value: 450000000,
      startDate: offsetDays(-120),
      endDate: offsetDays(240),
      status: 'ACTIVE',
      termsSummary:
        'Bảo trì định kỳ hàng tháng, SLA phản hồi sự cố nghiêm trọng trong 4 giờ, thanh toán theo quý.',
      rejectionReason: '',
      createdBy: staff1._id,
    },
    {
      contractCode: 'HD-2026-002',
      title: 'Hợp đồng dịch vụ Cloud Server & Sao lưu dữ liệu',
      partnerId: partner1._id,
      assignedStaffId: staff1._id,
      version: 1,
      value: 180000000,
      startDate: offsetDays(-350),
      endDate: offsetDays(14),
      status: 'EXPIRING_SOON',
      termsSummary:
        'Cung cấp cụm máy chủ dự phòng uptime 99.9%, sao lưu tự động mỗi ngày, lưu trữ 30 bản gần nhất.',
      rejectionReason: '',
      createdBy: staff1._id,
    },
    {
      contractCode: 'HD-2026-003',
      title: 'Hợp đồng tư vấn chuyển đổi số giai đoạn 1',
      partnerId: partner2._id,
      assignedStaffId: staff2._id,
      version: 1,
      value: 320000000,
      startDate: offsetDays(1),
      endDate: offsetDays(180),
      status: 'PENDING_APPROVAL',
      termsSummary:
        'Khảo sát quy trình nội bộ, thiết kế kiến trúc hệ thống và đào tạo người dùng trong 6 tháng.',
      rejectionReason: '',
      createdBy: staff2._id,
    },
    {
      contractCode: 'HD-2026-004',
      title: 'Hợp đồng triển khai cổng thông tin khách hàng',
      partnerId: partner2._id,
      assignedStaffId: staff2._id,
      version: 1,
      value: 210000000,
      startDate: offsetDays(15),
      endDate: offsetDays(210),
      status: 'DRAFT',
      termsSummary:
        'Bản nháp đang hoàn thiện phạm vi module đăng nhập SSO, tra cứu hợp đồng và báo cáo KPI.',
      rejectionReason: '',
      createdBy: staff2._id,
    },
  ];

  const contracts = {};
  for (const def of contractDefs) {
    const doc = await Contract.findOneAndUpdate(
      { contractCode: def.contractCode },
      { $setOnInsert: def },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    contracts[def.contractCode] = doc;
  }

  // 4. Seed 2 Yêu cầu PENDING trên 2 hợp đồng khác nhau (tuân thủ Unique Partial Index)
  const existingReq1 = await ContractRequest.findOne({
    contractId: contracts['HD-2026-001']._id,
    status: 'PENDING',
  });
  if (!existingReq1) {
    const hasAny1 = await ContractRequest.findOne({
      contractId: contracts['HD-2026-001']._id,
      reason: 'Đề nghị điều chỉnh lịch bảo trì định kỳ sang tối thứ Bảy hàng tháng.',
    });
    if (!hasAny1) {
      await ContractRequest.create({
        contractId: contracts['HD-2026-001']._id,
        requestedBy: customer1._id,
        requesterRole: 'CUSTOMER',
        requestType: 'AMENDMENT',
        proposedEndDate: null,
        reason: 'Đề nghị điều chỉnh lịch bảo trì định kỳ sang tối thứ Bảy hàng tháng.',
        status: 'PENDING',
      });
    }
  }

  const existingReq2 = await ContractRequest.findOne({
    contractId: contracts['HD-2026-002']._id,
    status: 'PENDING',
  });
  if (!existingReq2) {
    const hasAny2 = await ContractRequest.findOne({
      contractId: contracts['HD-2026-002']._id,
      reason: 'Khách hàng đồng ý gia hạn thêm 1 năm do hợp đồng sắp hết hạn trong 14 ngày.',
    });
    if (!hasAny2) {
      await ContractRequest.create({
        contractId: contracts['HD-2026-002']._id,
        requestedBy: staff1._id,
        requesterRole: 'STAFF',
        requestType: 'RENEW',
        proposedEndDate: offsetDays(379),
        reason: 'Khách hàng đồng ý gia hạn thêm 1 năm do hợp đồng sắp hết hạn trong 14 ngày.',
        status: 'PENDING',
      });
    }
  }

  // 5. Seed 2 Nhật ký bàn giao
  const handoverDefs = [
    {
      contractId: contracts['HD-2026-001']._id,
      updatedBy: staff1._id,
      milestoneTitle: 'Bàn giao tài liệu vận hành ERP đợt 1',
      note: 'Đã hoàn thành hướng dẫn sử dụng và gửi biên bản nghiệm thu để khách hàng xác nhận.',
      evidenceUrl: 'https://example.com/contract-desk/evidence/hd-2026-001-dot-1',
      status: 'SUBMITTED',
    },
    {
      contractId: contracts['HD-2026-002']._id,
      updatedBy: staff1._id,
      milestoneTitle: 'Kiểm tra dung lượng & báo cáo sao lưu quý IV',
      note: 'Đang tổng hợp log snapshot và kiểm tra thời gian khôi phục mẫu.',
      evidenceUrl: 'https://example.com/contract-desk/evidence/hd-2026-002-backup-q4',
      status: 'IN_PROGRESS',
    },
  ];

  for (const h of handoverDefs) {
    await HandoverLog.findOneAndUpdate(
      { contractId: h.contractId, milestoneTitle: h.milestoneTitle },
      { $setOnInsert: h },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  }

  console.log('[SEED] Hoàn tất seed dữ liệu mẫu Contract Desk (idempotent):');
  console.log(`  - Admin: ${admin.email} / 123456`);
  console.log(`  - Staff: ${staff1.email}, ${staff2.email} / 123456`);
  console.log(`  - Customer: ${customer1.email}, ${customer2.email} / 123456`);
  console.log('  - 2 đối tác, 4 hợp đồng, 2 yêu cầu PENDING, 2 nhật ký bàn giao.');

  await mongoose.disconnect();
}

runSeed().catch(async (err) => {
  console.error('[SEED ERROR]', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
