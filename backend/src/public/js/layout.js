(function () {
  window.CDCurrentUser = null;

  function applyRoleNav(user) {
    const adminLinks = document.querySelectorAll('[data-role="ADMIN"]');
    adminLinks.forEach((el) => {
      el.classList.toggle('hidden', user.role !== 'ADMIN');
    });

    const nonAdminLinks = document.querySelectorAll('[data-role-non-admin="true"]');
    nonAdminLinks.forEach((el) => {
      el.classList.toggle('hidden', user.role === 'ADMIN');
    });

    const userArea = document.getElementById('sidebar-user-area');
    if (userArea) {
      userArea.innerHTML = `
        ${CD.avatarHtml(user.name)}
        <div class="user-chip-info">
          <div class="user-chip-name">${CD.escapeHtml(user.name)}</div>
          <div class="user-chip-role">${CD.escapeHtml(user.role)} · ${CD.escapeHtml(user.email)}</div>
        </div>
      `;
    }

    const fullPath = window.location.pathname + window.location.search;
    const path = window.location.pathname;
    document.querySelectorAll('.sidebar-nav .nav-link').forEach((link) => {
      const href = link.getAttribute('href');
      if (href === fullPath || (href === path && !window.location.search) || (href !== '/' && !href.includes('?') && path.startsWith(`${href}/`))) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  function bindShellControls() {
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', CD.logout);
    }

    const toggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');

    const closeDrawer = () => {
      sidebar?.classList.remove('open');
      backdrop?.classList.remove('open');
    };

    toggle?.addEventListener('click', () => {
      sidebar?.classList.toggle('open');
      backdrop?.classList.toggle('open');
    });
    backdrop?.addEventListener('click', closeDrawer);

    // Đóng modal khi click nền hoặc nút [data-close-modal]
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => CD.closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('open');
      });
    });
  }

  window.CDInitPage = async function (requiredRoles, onReady) {
    bindShellControls();

    if (!CD.getToken()) {
      window.location.href = '/login';
      return;
    }

    try {
      const user = await CD.apiFetch('/api/auth/me');
      window.CDCurrentUser = user;
      CD.setSession(CD.getToken(), user);
      applyRoleNav(user);

      if (Array.isArray(requiredRoles) && requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
        const content = document.getElementById('page-content');
        if (content) {
          content.innerHTML = `
            <div class="card">
              <div class="state-box">
                <div class="state-title" style="color:var(--danger)">Không có quyền truy cập (403)</div>
                <p>Vai trò <strong>${CD.escapeHtml(user.role)}</strong> không được phép truy cập trang này.</p>
                <a class="btn btn-primary" href="${user.role === 'ADMIN' ? '/dashboard' : '/my-contracts'}">Quay về trang chính</a>
              </div>
            </div>`;
        }
        return;
      }

      if (typeof onReady === 'function') {
        await onReady(user);
      }
    } catch (err) {
      if (err.status !== 401) {
        CD.showToast(err.message || 'Không thể tải thông tin phiên đăng nhập.', 'error');
      }
    }
  };
})();
