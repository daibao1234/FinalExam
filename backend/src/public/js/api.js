(function () {
  const TOKEN_KEY = 'contractdesk_token';
  const USER_KEY = 'contractdesk_user';

  const AVATAR_COLORS = [
    '#1d4ed8', '#0891b2', '#059669', '#d97706',
    '#4f46e5', '#be185d', '#e11d48', '#0f766e',
  ];

  const STATUS_LABELS = {
    DRAFT: 'Bản nháp',
    PENDING_APPROVAL: 'Chờ duyệt',
    ACTIVE: 'Đang hiệu lực',
    EXPIRING_SOON: 'Sắp hết hạn',
    EXPIRED: 'Đã hết hạn',
    TERMINATED: 'Đã thanh lý',
    PENDING: 'Chờ duyệt',
    APPROVED: 'Đã duyệt',
    REJECTED: 'Từ chối',
    IN_PROGRESS: 'Đang thực hiện',
    SUBMITTED: 'Chờ khách XN',
    CONFIRMED_BY_CUSTOMER: 'Khách đã xác nhận',
  };

  const REQUEST_TYPE_LABELS = {
    RENEW: 'Gia hạn',
    AMENDMENT: 'Điều chỉnh',
    TERMINATE: 'Thanh lý',
  };

  const ROLE_LABELS = {
    ADMIN: 'Quản trị viên',
    STAFF: 'Nhân viên phụ trách',
    CUSTOMER: 'Khách hàng',
  };

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || '';
  }

  function setSession(token, user, remember = false) {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  }

  function getCachedUser() {
    try {
      const raw = sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function clearSession() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function logout() {
    clearSession();
    window.location.href = '/login';
  }

  async function apiFetch(url, options = {}) {
    const token = getToken();
    const headers = Object.assign(
      { 'Content-Type': 'application/json' },
      options.headers || {}
    );
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(url, Object.assign({}, options, { headers }));

    if (res.status === 204) {
      return null;
    }

    let payload = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }

    if (res.status === 401 && !options.skipAuthRedirect) {
      clearSession();
      window.location.href = '/login';
      throw new Error(payload?.error?.message || 'Phiên đăng nhập đã hết hạn.');
    }

    if (!res.ok) {
      const err = new Error(payload?.error?.message || `Lỗi máy chủ (${res.status}).`);
      err.status = res.status;
      err.code = payload?.error?.code || 'ERROR';
      throw err;
    }

    return payload?.data;
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatVND(amount) {
    const num = Number(amount) || 0;
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(num);
  }

  function formatCompactVND(amount) {
    const num = Number(amount) || 0;
    if (num >= 1_000_000_000) {
      return `${(num / 1_000_000_000).toFixed(2).replace(/\.00$/, '')} tỷ ₫`;
    }
    if (num >= 1_000_000) {
      return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')} tr ₫`;
    }
    return formatVND(num);
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('vi-VN');
  }

  function formatDateTime(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatRelativeTime(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '—';
    const diffMs = Date.now() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Vừa xong';
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} giờ trước`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay} ngày trước`;
    return formatDate(dateStr);
  }

  function toInputDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  }

  function statusBadge(status) {
    const key = String(status || '').toLowerCase();
    const label = STATUS_LABELS[status] || status || '—';
    return `<span class="badge badge-${escapeHtml(key)}"><span class="badge-dot"></span>${escapeHtml(label)}</span>`;
  }

  function requestTypeLabel(type) {
    return REQUEST_TYPE_LABELS[type] || type || '—';
  }

  function roleLabel(role) {
    return ROLE_LABELS[role] || role || '—';
  }

  function initialsOf(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function avatarColor(seed) {
    const str = String(seed || 'CD');
    let hash = 0;
    for (let i = 0; i < str.length; i += 1) {
      hash = (hash * 31 + str.charCodeAt(i)) | 0;
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  }

  function avatarHtml(name, small = false) {
    const cls = small ? 'avatar avatar-sm' : 'avatar';
    return `<span class="${cls}" style="background:${avatarColor(name)}">${escapeHtml(initialsOf(name))}</span>`;
  }

  function ensureToastContainer() {
    let el = document.getElementById('toast-container');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast-container';
      el.className = 'toast-container';
      document.body.appendChild(el);
    }
    return el;
  }

  function showToast(message, type = 'info') {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('toast-leave');
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }

  function renderLoading(message = 'Đang tải dữ liệu...') {
    return `<div class="state-box"><div class="spinner"></div><div>${escapeHtml(message)}</div></div>`;
  }

  function renderSkeleton(type = 'table') {
    if (type === 'dashboard') {
      return `
        <div class="kpi-grid kpi-grid-6">
          ${Array.from({ length: 6 })
            .map(
              () => `
            <div class="kpi-card">
              <div class="skeleton" style="height:14px;width:55%"></div>
              <div class="skeleton" style="height:32px;width:45%;margin-top:8px"></div>
              <div class="skeleton" style="height:12px;width:75%;margin-top:6px"></div>
            </div>`
            )
            .join('')}
        </div>
        <div class="grid-2">
          <div class="card"><div class="card-body"><div class="skeleton" style="height:220px"></div></div></div>
          <div class="card"><div class="card-body"><div class="skeleton" style="height:220px"></div></div></div>
        </div>`;
    }
    if (type === 'cards') {
      return `
        <div class="grid-3">
          ${Array.from({ length: 3 })
            .map(
              () => `
            <div class="card"><div class="card-body" style="display:flex;flex-direction:column;gap:12px">
              <div class="skeleton" style="height:16px;width:45%"></div>
              <div class="skeleton" style="height:20px;width:85%"></div>
              <div class="skeleton" style="height:48px;width:100%"></div>
              <div class="skeleton" style="height:34px;width:100%"></div>
            </div></div>`
            )
            .join('')}
        </div>`;
    }
    return `
      <div style="padding:18px 20px;display:flex;flex-direction:column;gap:12px">
        ${Array.from({ length: 5 })
          .map(
            () => `
          <div style="display:grid;grid-template-columns:1fr 2fr 1fr 1fr;gap:14px;align-items:center">
            <div class="skeleton" style="height:16px"></div>
            <div class="skeleton" style="height:16px"></div>
            <div class="skeleton" style="height:16px"></div>
            <div class="skeleton" style="height:26px;border-radius:999px"></div>
          </div>`
          )
          .join('')}
      </div>`;
  }

  function animateCountUp(el, targetValue, formatter = (v) => String(Math.round(v))) {
    if (!el) return;
    const end = Number(targetValue) || 0;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || end === 0) {
      el.textContent = formatter(end);
      return;
    }
    const duration = 680;
    const startTime = performance.now();
    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatter(end * eased);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = formatter(end);
      }
    }
    requestAnimationFrame(step);
  }

  function renderEmpty(title, subtitle = '') {
    return `
      <div class="state-box">
        <div class="empty-icon-wrap">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
        </div>
        <div class="state-title">${escapeHtml(title)}</div>
        <div class="cell-sub">${escapeHtml(subtitle)}</div>
      </div>`;
  }

  function renderError(message, retryAttr = '') {
    const retryBtn = retryAttr
      ? `<button type="button" class="btn btn-outline btn-sm" style="margin-top:14px" ${retryAttr}>Thử lại</button>`
      : '';
    return `
      <div class="state-box">
        <div class="state-title" style="color:var(--danger)">Không thể tải dữ liệu</div>
        <div class="cell-sub">${escapeHtml(message)}</div>
        ${retryBtn}
      </div>`;
  }

  function setButtonLoading(btn, isLoading, loadingText = 'Đang xử lý...') {
    if (!btn) return;
    if (isLoading) {
      btn.dataset.originalHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = `<span class="btn-spinner"></span><span>${escapeHtml(loadingText)}</span>`;
    } else {
      btn.disabled = false;
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
      }
    }
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  window.CD = {
    getToken,
    setSession,
    getCachedUser,
    clearSession,
    logout,
    apiFetch,
    escapeHtml,
    formatVND,
    formatCompactVND,
    formatDate,
    formatDateTime,
    formatRelativeTime,
    toInputDate,
    statusBadge,
    requestTypeLabel,
    roleLabel,
    STATUS_LABELS,
    avatarHtml,
    showToast,
    renderLoading,
    renderSkeleton,
    animateCountUp,
    renderEmpty,
    renderError,
    setButtonLoading,
    openModal,
    closeModal,
  };
})();
