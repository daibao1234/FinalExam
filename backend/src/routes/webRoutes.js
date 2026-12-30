const express = require('express');

const router = express.Router();

// Các view Pug đầy đủ sẽ được gắn ở Giai đoạn 3
router.get('/', (_req, res) => res.redirect('/login'));

const pages = [
  { path: '/login', view: 'login', title: 'Đăng nhập – Contract Desk', pageTitle: 'Đăng nhập' },
  { path: '/dashboard', view: 'dashboard', title: 'Dashboard – Contract Desk', pageTitle: 'Tổng quan hệ thống' },
  { path: '/partners', view: 'partners', title: 'Đối tác & Tài khoản – Contract Desk', pageTitle: 'Đối tác & Tài khoản' },
  { path: '/contracts', view: 'contracts', title: 'Quản lý hợp đồng – Contract Desk', pageTitle: 'Quản lý hợp đồng' },
  { path: '/contracts/:id', view: 'contract-detail', title: 'Chi tiết hợp đồng – Contract Desk', pageTitle: 'Chi tiết hợp đồng' },
  { path: '/requests', view: 'requests', title: 'Phê duyệt yêu cầu – Contract Desk', pageTitle: 'Phê duyệt yêu cầu' },
  { path: '/my-contracts', view: 'my-contracts', title: 'Hợp đồng của tôi – Contract Desk', pageTitle: 'Không gian hợp đồng' },
];

pages.forEach(({ path, view, title, pageTitle }) => {
  router.get(path, (req, res) => {
    res.render(view, {
      title,
      pageTitle,
      contractId: req.params.id || '',
    });
  });
});

module.exports = router;
