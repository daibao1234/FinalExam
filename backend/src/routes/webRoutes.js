const express = require('express');

const router = express.Router();

// Các view Pug đầy đủ sẽ được gắn ở Giai đoạn 3
router.get('/', (_req, res) => res.redirect('/login'));

const pages = [
  { path: '/login', view: 'login', title: 'Đăng nhập - Contract Desk' },
  { path: '/dashboard', view: 'dashboard', title: 'Dashboard - Contract Desk' },
  { path: '/partners', view: 'partners', title: 'Đối tác & Tài khoản - Contract Desk' },
  { path: '/contracts', view: 'contracts', title: 'Quản lý hợp đồng - Contract Desk' },
  { path: '/contracts/:id', view: 'contract-detail', title: 'Chi tiết hợp đồng - Contract Desk' },
  { path: '/requests', view: 'requests', title: 'Phê duyệt yêu cầu - Contract Desk' },
  { path: '/my-contracts', view: 'my-contracts', title: 'Hợp đồng của tôi - Contract Desk' },
];

pages.forEach(({ path, view, title }) => {
  router.get(path, (req, res) => {
    res.render(view, {
      title,
      contractId: req.params.id || '',
    });
  });
});

module.exports = router;
