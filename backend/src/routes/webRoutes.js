const express = require('express');

const router = express.Router();

// Trang giới thiệu sản phẩm (mặc định khi truy cập /)
router.get('/', (_req, res) => {
  res.render('landing', {
    title: 'Contract Desk – Hệ thống quản lý hợp đồng doanh nghiệp',
  });
});

const pages = [
  { path: '/login', view: 'login', title: 'Đăng nhập – Contract Desk', pageTitle: 'Đăng nhập', initialMode: 'login' },
  { path: '/register', view: 'login', title: 'Đăng ký khách hàng – Contract Desk', pageTitle: 'Đăng ký', initialMode: 'register' },
  { path: '/dashboard', view: 'dashboard', title: 'Dashboard – Contract Desk', pageTitle: 'Tổng quan hệ thống' },
  { path: '/partners', view: 'partners', title: 'Đối tác & Tài khoản – Contract Desk', pageTitle: 'Đối tác & Tài khoản' },
  { path: '/contracts', view: 'contracts', title: 'Quản lý hợp đồng – Contract Desk', pageTitle: 'Quản lý hợp đồng' },
  { path: '/contracts/:id', view: 'contract-detail', title: 'Chi tiết hợp đồng – Contract Desk', pageTitle: 'Chi tiết hợp đồng' },
  { path: '/requests', view: 'requests', title: 'Phê duyệt yêu cầu – Contract Desk', pageTitle: 'Phê duyệt yêu cầu' },
  { path: '/my-contracts', view: 'my-contracts', title: 'Hợp đồng của tôi – Contract Desk', pageTitle: 'Không gian hợp đồng' },
];

pages.forEach(({ path, view, title, pageTitle, initialMode }) => {
  router.get(path, (req, res) => {
    res.render(view, {
      title,
      pageTitle,
      initialMode: initialMode || 'login',
      contractId: req.params.id || '',
    });
  });
});

module.exports = router;
