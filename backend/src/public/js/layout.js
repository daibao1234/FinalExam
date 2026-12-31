(function () {
  const SIDEBAR_KEY = 'contractdesk_sidebar_collapsed';
  window.CDCurrentUser = null;

  function formatTodayVietnamese() {
    try {
      const text = new Date().toLocaleDateString('vi-VN', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
      return text.charAt(0).toUpperCase() + text.slice(1);
    } catch {
      return '';
    }
  }

  function applyRoleNav(user) {
    document.querySelectorAll('[data-role="ADMIN"]').forEach((el) => {
      el.classList.toggle('hidden', user.role !== 'ADMIN');
    });

    document.querySelectorAll('[data-role-non-admin="true"]').forEach((el) => {
      el.classList.toggle('hidden', user.role === 'ADMIN');
    });

    const userArea = document.getElementById('sidebar-user-area');
    if (userArea) {
      userArea.innerHTML = `
        ${CD.avatarHtml(user.name)}
        <div class="user-chip-info">
          <div class="user-chip-name">${CD.escapeHtml(user.name)}</div>
          <div class="user-chip-role">${CD.escapeHtml(CD.roleLabel(user.role))}</div>
        </div>`;
    }

    const topAvatar = document.getElementById('topbar-user-avatar');
    const topName = document.getElementById('topbar-user-name');
    const topRole = document.getElementById('topbar-user-role');
    const dropName = document.getElementById('dropdown-user-name');
    const dropEmail = document.getElementById('dropdown-user-email');

    if (topAvatar) topAvatar.innerHTML = CD.avatarHtml(user.name, true);
    if (topName) topName.textContent = user.name;
    if (topRole) topRole.textContent = CD.roleLabel(user.role);
    if (dropName) dropName.textContent = user.name;
    if (dropEmail) dropEmail.textContent = `${user.email} · ${user.role}`;

    const fullPath = window.location.pathname + window.location.search;
    const path = window.location.pathname;
    document.querySelectorAll('.sidebar-nav .nav-link').forEach((link) => {
      const href = link.getAttribute('href');
      const isMatch =
        href === fullPath ||
        (href === path && !window.location.search) ||
        (href !== '/' && !href.includes('?') && path.startsWith(`${href}/`));
      link.classList.toggle('active', isMatch);
    });
  }

  async function loadTopbarNotifications() {
    const badge = document.getElementById('notif-badge');
    const countLabel = document.getElementById('notif-count-label');
    const listEl = document.getElementById('notif-list');
    if (!badge || !listEl) return;

    try {
      const summary = await CD.apiFetch('/api/dashboard/summary');
      const alerts = summary?.alerts || [];
      if (alerts.length > 0) {
        badge.textContent = alerts.length > 9 ? '9+' : String(alerts.length);
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
      if (countLabel) countLabel.textContent = `${alerts.length} mục`;

      if (alerts.length === 0) {
        listEl.innerHTML = '<div class="notif-empty">Không có cảnh báo nào cần xử lý.</div>';
        return;
      }

      listEl.innerHTML = alerts
        .slice(0, 6)
        .map(
          (a) => `
          <a class="notif-item notif-${CD.escapeHtml(a.severity || 'info')}" href="${CD.escapeHtml(a.link || '#')}">
            <span class="notif-dot"></span>
            <div style="min-width:0;flex:1">
              <div class="notif-title">${CD.escapeHtml(a.title)}</div>
              <div class="notif-sub">${CD.escapeHtml(a.subtitle || '')}</div>
            </div>
          </a>`
        )
        .join('');
    } catch {
      listEl.innerHTML = '<div class="notif-empty">Không thể tải thông báo.</div>';
    }
  }

  function bindShellControls() {
    const dateEl = document.getElementById('topbar-date');
    if (dateEl) dateEl.textContent = formatTodayVietnamese();

    document.getElementById('btn-logout')?.addEventListener('click', CD.logout);
    document.getElementById('btn-topbar-logout')?.addEventListener('click', CD.logout);

    // Desktop sidebar collapse toggle
    const shell = document.getElementById('app-shell');
    const collapseBtn = document.getElementById('sidebar-collapse');
    try {
      if (localStorage.getItem(SIDEBAR_KEY) === '1' && window.innerWidth > 860) {
        shell?.classList.add('sidebar-collapsed');
      }
    } catch {
      // ignore
    }
    collapseBtn?.addEventListener('click', () => {
      if (!shell) return;
      const collapsed = shell.classList.toggle('sidebar-collapsed');
      try {
        localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
      } catch {
        // ignore
      }
    });

    // Mobile drawer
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

    // Dropdown toggles (Notifications & User menu)
    const dropdowns = [
      { btn: 'btn-notif', menu: 'notif-menu' },
      { btn: 'btn-user-menu', menu: 'user-menu' },
    ];

    function closeAllDropdowns() {
      dropdowns.forEach(({ menu }) => document.getElementById(menu)?.classList.remove('open'));
    }

    dropdowns.forEach(({ btn, menu }) => {
      const btnEl = document.getElementById(btn);
      const menuEl = document.getElementById(menu);
      btnEl?.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !menuEl?.classList.contains('open');
        closeAllDropdowns();
        if (willOpen) menuEl?.classList.add('open');
      });
    });

    document.addEventListener('click', closeAllDropdowns);
    document.querySelectorAll('.dropdown-menu').forEach((m) => {
      m.addEventListener('click', (e) => {
        if (e.target.tagName !== 'A' && !e.target.closest('button')) {
          e.stopPropagation();
        }
      });
    });

    // Modals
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
      loadTopbarNotifications();

      if (Array.isArray(requiredRoles) && requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
        const content = document.getElementById('page-content');
        if (content) {
          content.innerHTML = `
            <div class="card">
              <div class="state-box">
                <div class="state-title" style="color:var(--danger)">Không có quyền truy cập (403)</div>
                <p class="cell-sub" style="margin:6px 0 16px">Vai trò <strong>${CD.escapeHtml(CD.roleLabel(user.role))}</strong> không được phép truy cập trang này.</p>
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
