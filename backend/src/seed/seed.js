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

function monthsAgoDate(monthsAgo, dayOfMonth = 12) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, Math.min(dayOfMonth, 25), 9, 30, 0);
  return d > now ? new Date(now.getTime() - DAY_MS) : d;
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

async function upsertPartner(def) {
  return Partner.findOneAndUpdate(
    { taxCode: def.taxCode },
    { $setOnInsert: def },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

async function upsertContract(def) {
  const existing = await Contract.findOne({ contractCode: def.contractCode });
  if (existing) return existing;
  return Contract.create(def);
}

async function ensureRequest(def) {
  const byReason = await ContractRequest.findOne({
    contractId: def.contractId,
    reason: def.reason,
  });
  if (byReason) return byReason;

  // Tuân thủ Unique Partial Index: nếu đã có yêu cầu PENDING khác trên hợp đồng này thì không tạo thêm PENDING
  if (def.status === 'PENDING') {
    const existingPending = await ContractRequest.findOne({
      contractId: def.contractId,
      status: 'PENDING',
    });
    if (existingPending) return existingPending;
  }

  return ContractRequest.create(def);
}

async function runSeed() {
  validateEnv();
  await connectDB();

  await Promise.all([
    User.init(),
    Partner.init(),
    Contract.init(),
    ContractRequest.init(),
    HandoverLog.init(),
  ]);

  const commonPasswordHash = await bcrypt.hash('123456', 10);

  // 1. Seed 8 tài khoản (giữ nguyên 5 tài khoản demo gốc + 3 tài khoản mở rộng, mật khẩu chung: 123456)
  const [admin, staff1, staff2, staff3, customer1, customer2, customer3, customer4] =
    await Promise.all([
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
        name: 'Vũ Quốc Bảo (Staff 3)',
        email: 'staff3@contractdesk.vn',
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
      upsertUser({
        name: 'Đỗ Hải Đăng (Đại Dương)',
        email: 'customer3@partner.vn',
        role: 'CUSTOMER',
        passwordHash: commonPasswordHash,
      }),
      upsertUser({
        name: 'Ngô Thanh Thảo (An Khang)',
        email: 'customer4@partner.vn',
        role: 'CUSTOMER',
        passwordHash: commonPasswordHash,
      }),
    ]);

  // 2. Seed 6 Đối tác đa ngành (giữ nguyên 2 đối tác gốc)
  const [partner1, partner2, partner3, partner4, partner5, partner6] = await Promise.all([
    upsertPartner({
      companyName: 'Công ty TNHH Sao Việt',
      taxCode: '0316543210',
      contactPerson: 'Lê Hoàng Nam',
      phone: '0901234567',
      email: 'contact@saoviet.vn',
      customerUserId: customer1._id,
      assignedStaffId: staff1._id,
    }),
    upsertPartner({
      companyName: 'Công ty CP Minh Phát',
      taxCode: '0319876543',
      contactPerson: 'Phạm Lan Anh',
      phone: '0907654321',
      email: 'contact@minhphat.vn',
      customerUserId: customer2._id,
      assignedStaffId: staff2._id,
    }),
    upsertPartner({
      companyName: 'Công ty CP Logistics Đại Dương',
      taxCode: '0314455667',
      contactPerson: 'Đỗ Hải Đăng',
      phone: '0912334455',
      email: 'ops@daiduonglogistics.vn',
      customerUserId: customer3._id,
      assignedStaffId: staff1._id,
    }),
    upsertPartner({
      companyName: 'Tập đoàn Bán lẻ An Khang',
      taxCode: '0317788990',
      contactPerson: 'Ngô Thanh Thảo',
      phone: '0938881122',
      email: 'procurement@ankhangretail.vn',
      customerUserId: customer4._id,
      assignedStaffId: staff2._id,
    }),
    upsertPartner({
      companyName: 'Công ty TNHH Y tế Phương Đông',
      taxCode: '0312233445',
      contactPerson: 'Bác sĩ Trần Gia Huy',
      phone: '0989112233',
      email: 'it@phuongdongmed.vn',
      customerUserId: customer3._id,
      assignedStaffId: staff3._id,
    }),
    upsertPartner({
      companyName: 'Công ty CP Năng lượng Xanh Việt Nam',
      taxCode: '0315566778',
      contactPerson: 'Hoàng Việt Dũng',
      phone: '0977665544',
      email: 'partners@greenenergy.vn',
      customerUserId: customer4._id,
      assignedStaffId: staff3._id,
    }),
  ]);

  // 3. Seed 16 Hợp đồng đa dạng lĩnh vực, đủ 6 trạng thái, trải đều 6 tháng gần nhất
  const contractDefs = [
    // 4 hợp đồng gốc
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
      createdAt: monthsAgoDate(4, 10),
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
      createdAt: monthsAgoDate(5, 18),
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
      createdAt: monthsAgoDate(0, 8),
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
      createdAt: monthsAgoDate(0, 14),
    },
    // 12 hợp đồng mở rộng đa ngành & đủ 6 trạng thái
    {
      contractCode: 'HD-2026-005',
      title: 'Hợp đồng triển khai hệ thống quản lý kho WMS toàn quốc',
      partnerId: partner3._id,
      assignedStaffId: staff1._id,
      version: 2,
      value: 980000000,
      startDate: offsetDays(-150),
      endDate: offsetDays(310),
      status: 'ACTIVE',
      termsSummary:
        'Triển khai WMS cho 6 trung tâm phân phối, tích hợp máy quét mã vạch và API vận chuyển.\n[v2] Bổ sung module đối soát tự động với hải quan.',
      rejectionReason: '',
      createdBy: staff1._id,
      createdAt: monthsAgoDate(5, 8),
    },
    {
      contractCode: 'HD-2026-006',
      title: 'Hợp đồng vận hành trung tâm giám sát an ninh mạng SOC 24/7',
      partnerId: partner4._id,
      assignedStaffId: staff2._id,
      version: 1,
      value: 1250000000,
      startDate: offsetDays(-110),
      endDate: offsetDays(255),
      status: 'ACTIVE',
      termsSummary:
        'Giám sát SIEM 24/7, ứng cứu sự cố trong 30 phút, báo cáo kiểm thử xâm nhập định kỳ hàng quý.',
      rejectionReason: '',
      createdBy: staff2._id,
      createdAt: monthsAgoDate(4, 21),
    },
    {
      contractCode: 'HD-2026-007',
      title: 'Hợp đồng cung cấp giải pháp POS & tích hợp hóa đơn điện tử',
      partnerId: partner4._id,
      assignedStaffId: staff2._id,
      version: 2,
      value: 540000000,
      startDate: offsetDays(-340),
      endDate: offsetDays(6),
      status: 'EXPIRING_SOON',
      termsSummary:
        'Cung cấp phần mềm bán hàng cho 45 cửa hàng, đồng bộ tồn kho thời gian thực và phát hành hóa đơn tự động.',
      rejectionReason: '',
      createdBy: staff2._id,
      createdAt: monthsAgoDate(3, 12),
    },
    {
      contractCode: 'HD-2026-008',
      title: 'Hợp đồng xây dựng nền tảng Hồ sơ bệnh án điện tử (EMR Cloud)',
      partnerId: partner5._id,
      assignedStaffId: staff3._id,
      version: 1,
      value: 860000000,
      startDate: offsetDays(-95),
      endDate: offsetDays(270),
      status: 'ACTIVE',
      termsSummary:
        'Lưu trữ hồ sơ bệnh án đạt chuẩn mã hóa AES-256, tích hợp hệ thống xét nghiệm LIS và chẩn đoán hình ảnh PACS.',
      rejectionReason: '',
      createdBy: staff3._id,
      createdAt: monthsAgoDate(3, 24),
    },
    {
      contractCode: 'HD-2026-009',
      title: 'Hợp đồng bảo trì hạ tầng Data Center & mạng nội bộ',
      partnerId: partner3._id,
      assignedStaffId: staff1._id,
      version: 1,
      value: 295000000,
      startDate: offsetDays(-80),
      endDate: offsetDays(22),
      status: 'EXPIRING_SOON',
      termsSummary:
        'Kiểm tra định kỳ hệ thống UPS, switch lõi và tối ưu băng thông đường truyền dự phòng hàng tháng.',
      rejectionReason: '',
      createdBy: staff1._id,
      createdAt: monthsAgoDate(2, 9),
    },
    {
      contractCode: 'HD-2026-010',
      title: 'Hợp đồng phát triển ứng dụng đặt lịch khám bệnh di động',
      partnerId: partner5._id,
      assignedStaffId: staff3._id,
      version: 1,
      value: 410000000,
      startDate: offsetDays(5),
      endDate: offsetDays(240),
      status: 'PENDING_APPROVAL',
      termsSummary:
        'Xây dựng app iOS/Android đặt lịch khám, nhắc lịch uống thuốc và trả kết quả xét nghiệm trực tuyến.',
      rejectionReason: '',
      createdBy: staff3._id,
      createdAt: monthsAgoDate(1, 16),
    },
    {
      contractCode: 'HD-2026-011',
      title: 'Hợp đồng thuê bản quyền bộ công cụ BI & Phân tích dữ liệu',
      partnerId: partner1._id,
      assignedStaffId: staff1._id,
      version: 1,
      value: 145000000,
      startDate: offsetDays(-400),
      endDate: offsetDays(-25),
      status: 'EXPIRED',
      termsSummary:
        'Cấp 50 tài khoản Power BI Enterprise kèm 04 buổi đào tạo xây dựng báo cáo tài chính tự động.',
      rejectionReason: '',
      createdBy: staff1._id,
      createdAt: monthsAgoDate(4, 5),
    },
    {
      contractCode: 'HD-2026-012',
      title: 'Hợp đồng kiểm toán bảo mật ứng dụng web & API',
      partnerId: partner2._id,
      assignedStaffId: staff2._id,
      version: 1,
      value: 95000000,
      startDate: offsetDays(-210),
      endDate: offsetDays(-12),
      status: 'EXPIRED',
      termsSummary:
        'Đánh giá lỗ hổng theo chuẩn OWASP Top 10, kiểm tra phân quyền API và bàn giao báo cáo khắc phục.',
      rejectionReason: '',
      createdBy: staff2._id,
      createdAt: monthsAgoDate(2, 19),
    },
    {
      contractCode: 'HD-2026-013',
      title: 'Hợp đồng dịch vụ tổng đài chăm sóc khách hàng VoIP',
      partnerId: partner4._id,
      assignedStaffId: staff2._id,
      version: 2,
      value: 120000000,
      startDate: offsetDays(-260),
      endDate: offsetDays(90),
      status: 'TERMINATED',
      termsSummary:
        'Cung cấp tổng đài 30 nhánh nội bộ và ghi âm cuộc gọi. Đã thống nhất thanh lý sớm do khách hàng chuyển sang nền tảng hợp nhất.',
      rejectionReason: '',
      createdBy: staff2._id,
      createdAt: monthsAgoDate(5, 3),
    },
    {
      contractCode: 'HD-2026-014',
      title: 'Hợp đồng tư vấn giám sát IoT cho trạm điện mặt trời',
      partnerId: partner6._id,
      assignedStaffId: staff3._id,
      version: 1,
      value: 620000000,
      startDate: offsetDays(20),
      endDate: offsetDays(365),
      status: 'DRAFT',
      termsSummary:
        'Lắp đặt gateway thu thập dữ liệu sản lượng điện thời gian thực và cảnh báo sự cố inverter.',
      rejectionReason: 'Cần bổ sung phụ lục điều khoản bảo hành thiết bị phần cứng 24 tháng trước khi trình lại.',
      createdBy: staff3._id,
      createdAt: monthsAgoDate(1, 22),
    },
    {
      contractCode: 'HD-2026-015',
      title: 'Hợp đồng cung cấp chữ ký số & chứng thực tài liệu điện tử',
      partnerId: partner3._id,
      assignedStaffId: staff1._id,
      version: 1,
      value: 65000000,
      startDate: offsetDays(-45),
      endDate: offsetDays(320),
      status: 'ACTIVE',
      termsSummary:
        'Gói 20.000 lượt ký số API/năm, lưu trữ nhật ký kiểm toán pháp lý 10 năm.',
      rejectionReason: '',
      createdBy: staff1._id,
      createdAt: monthsAgoDate(1, 9),
    },
    {
      contractCode: 'HD-2026-016',
      title: 'Hợp đồng triển khai hệ thống đào tạo nội bộ E-Learning',
      partnerId: partner5._id,
      assignedStaffId: staff3._id,
      version: 1,
      value: 240000000,
      startDate: offsetDays(-30),
      endDate: offsetDays(335),
      status: 'ACTIVE',
      termsSummary:
        'Cung cấp LMS cho 600 nhân sự y tế, quản lý chứng chỉ đào tạo liên tục và thi trắc nghiệm định kỳ.',
      rejectionReason: '',
      createdBy: staff3._id,
      createdAt: monthsAgoDate(0, 5),
    },
  ];

  const contracts = {};
  for (const def of contractDefs) {
    contracts[def.contractCode] = await upsertContract(def);
  }

  // 4. Seed 8 Yêu cầu thay đổi (3 PENDING trên 3 HĐ khác nhau, 3 APPROVED, 2 REJECTED)
  const requestDefs = [
    {
      contractId: contracts['HD-2026-001']._id,
      requestedBy: customer1._id,
      requesterRole: 'CUSTOMER',
      requestType: 'AMENDMENT',
      proposedEndDate: null,
      reason: 'Đề nghị điều chỉnh lịch bảo trì định kỳ sang tối thứ Bảy hàng tháng.',
      status: 'PENDING',
    },
    {
      contractId: contracts['HD-2026-002']._id,
      requestedBy: staff1._id,
      requesterRole: 'STAFF',
      requestType: 'RENEW',
      proposedEndDate: offsetDays(379),
      reason: 'Khách hàng đồng ý gia hạn thêm 1 năm do hợp đồng sắp hết hạn trong 14 ngày.',
      status: 'PENDING',
    },
    {
      contractId: contracts['HD-2026-007']._id,
      requestedBy: customer4._id,
      requesterRole: 'CUSTOMER',
      requestType: 'RENEW',
      proposedEndDate: offsetDays(370),
      reason: 'Gia hạn gói POS thêm 12 tháng và bổ sung 10 chi nhánh mới mở trong quý I.',
      status: 'PENDING',
    },
    {
      contractId: contracts['HD-2026-005']._id,
      requestedBy: customer3._id,
      requesterRole: 'CUSTOMER',
      requestType: 'AMENDMENT',
      proposedEndDate: null,
      reason: 'Bổ sung tích hợp API đối soát tự động với hệ thống hải quan điện tử.',
      status: 'APPROVED',
      reviewNote: 'Đã thống nhất phạm vi bổ sung và cập nhật lên phiên bản v2.',
      reviewedBy: admin._id,
      reviewedAt: offsetDays(-35),
    },
    {
      contractId: contracts['HD-2026-013']._id,
      requestedBy: customer4._id,
      requesterRole: 'CUSTOMER',
      requestType: 'TERMINATE',
      proposedEndDate: null,
      reason: 'Đề nghị thanh lý sớm dịch vụ tổng đài VoIP do hợp nhất hạ tầng tập đoàn.',
      status: 'APPROVED',
      reviewNote: 'Chấp thuận thanh lý theo biên bản đối chiếu công nợ đã ký.',
      reviewedBy: admin._id,
      reviewedAt: offsetDays(-20),
    },
    {
      contractId: contracts['HD-2026-006']._id,
      requestedBy: staff2._id,
      requesterRole: 'STAFF',
      requestType: 'AMENDMENT',
      proposedEndDate: null,
      reason: 'Cập nhật đầu mối nhận cảnh báo sự cố khẩn cấp phía An Khang.',
      status: 'APPROVED',
      reviewNote: 'Đã duyệt cập nhật danh sách liên hệ trực chiến.',
      reviewedBy: admin._id,
      reviewedAt: offsetDays(-15),
    },
    {
      contractId: contracts['HD-2026-008']._id,
      requestedBy: staff3._id,
      requesterRole: 'STAFF',
      requestType: 'RENEW',
      proposedEndDate: offsetDays(400),
      reason: 'Đề xuất gia hạn sớm hợp đồng EMR Cloud thêm 4 tháng.',
      status: 'REJECTED',
      reviewNote: 'Hợp đồng còn hơn 8 tháng hiệu lực, vui lòng trình gia hạn khi còn dưới 60 ngày.',
      reviewedBy: admin._id,
      reviewedAt: offsetDays(-10),
    },
    {
      contractId: contracts['HD-2026-009']._id,
      requestedBy: customer3._id,
      requesterRole: 'CUSTOMER',
      requestType: 'AMENDMENT',
      proposedEndDate: null,
      reason: 'Đề nghị giảm tần suất bảo trì Data Center xuống 2 tháng/lần.',
      status: 'REJECTED',
      reviewNote: 'Không đáp ứng tiêu chuẩn SLA vận hành an toàn của trung tâm dữ liệu.',
      reviewedBy: admin._id,
      reviewedAt: offsetDays(-7),
    },
  ];

  for (const r of requestDefs) {
    await ensureRequest(r);
  }

  // 5. Seed 10 Nhật ký bàn giao đủ 3 trạng thái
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
    {
      contractId: contracts['HD-2026-005']._id,
      updatedBy: customer3._id,
      milestoneTitle: 'Nghiệm thu triển khai WMS tại kho miền Nam',
      note: 'Hệ thống chạy ổn định với 12.000 mã hàng, khách hàng đã ký xác nhận.',
      evidenceUrl: 'https://example.com/contract-desk/evidence/hd-2026-005-wms-mn',
      status: 'CONFIRMED_BY_CUSTOMER',
    },
    {
      contractId: contracts['HD-2026-005']._id,
      updatedBy: staff1._id,
      milestoneTitle: 'Bàn giao kết nối API đối soát hải quan',
      note: 'Đã hoàn tất kiểm thử UAT, gửi khách hàng xác nhận chính thức.',
      evidenceUrl: 'https://example.com/contract-desk/evidence/hd-2026-005-customs',
      status: 'SUBMITTED',
    },
    {
      contractId: contracts['HD-2026-006']._id,
      updatedBy: customer4._id,
      milestoneTitle: 'Bàn giao báo cáo giám sát SOC tháng 11',
      note: 'Không ghi nhận sự cố rò rỉ dữ liệu, 100% cảnh báo xử lý đúng SLA.',
      evidenceUrl: 'https://example.com/contract-desk/evidence/hd-2026-006-soc-t11',
      status: 'CONFIRMED_BY_CUSTOMER',
    },
    {
      contractId: contracts['HD-2026-007']._id,
      updatedBy: customer4._id,
      milestoneTitle: 'Nghiệm thu đồng bộ hóa đơn điện tử 45 cửa hàng',
      note: 'Toàn bộ 45 điểm bán phát hành hóa đơn tự động thành công.',
      evidenceUrl: 'https://example.com/contract-desk/evidence/hd-2026-007-pos-45',
      status: 'CONFIRMED_BY_CUSTOMER',
    },
    {
      contractId: contracts['HD-2026-008']._id,
      updatedBy: staff3._id,
      milestoneTitle: 'Bàn giao phân hệ quản lý bệnh án ngoại trú',
      note: 'Đã tập huấn cho 120 bác sĩ và điều dưỡng, chờ xác nhận nghiệm thu.',
      evidenceUrl: 'https://example.com/contract-desk/evidence/hd-2026-008-emr-1',
      status: 'SUBMITTED',
    },
    {
      contractId: contracts['HD-2026-009']._id,
      updatedBy: staff1._id,
      milestoneTitle: 'Bảo trì định kỳ UPS & kiểm thử chuyển mạch dự phòng',
      note: 'Đang thực hiện đo tải nguồn tại phòng máy chủ chính.',
      evidenceUrl: 'https://example.com/contract-desk/evidence/hd-2026-009-ups',
      status: 'IN_PROGRESS',
    },
    {
      contractId: contracts['HD-2026-015']._id,
      updatedBy: customer3._id,
      milestoneTitle: 'Kích hoạt chứng thư số & tài liệu tích hợp API',
      note: 'Đội kỹ thuật Đại Dương đã ký thử thành công trên môi trường production.',
      evidenceUrl: 'https://example.com/contract-desk/evidence/hd-2026-015-esign',
      status: 'CONFIRMED_BY_CUSTOMER',
    },
    {
      contractId: contracts['HD-2026-016']._id,
      updatedBy: staff3._id,
      milestoneTitle: 'Khởi tạo hệ thống LMS & import 600 tài khoản học viên',
      note: 'Đang cấu hình ngân hàng câu hỏi và mẫu chứng chỉ điện tử.',
      evidenceUrl: 'https://example.com/contract-desk/evidence/hd-2026-016-lms',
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

  const [uCount, pCount, cCount, rCount, hCount] = await Promise.all([
    User.countDocuments(),
    Partner.countDocuments(),
    Contract.countDocuments(),
    ContractRequest.countDocuments(),
    HandoverLog.countDocuments(),
  ]);

  console.log('[SEED] Hoàn tất seed dữ liệu đa dạng Contract Desk (idempotent):');
  console.log(`  - Users: ${uCount} (mật khẩu chung: 123456)`);
  console.log(`  - Partners: ${pCount}`);
  console.log(`  - Contracts: ${cCount}`);
  console.log(`  - ContractRequests: ${rCount}`);
  console.log(`  - HandoverLogs: ${hCount}`);

  await mongoose.disconnect();
}

runSeed().catch(async (err) => {
  console.error('[SEED ERROR]', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
