(function () {
  const TOKEN_KEY = 'contractdesk_token';
  const USER_KEY = 'contractdesk_user';

  const AVATAR_COLORS = [
    '#2563eb', '#0891b2', '#059669', '#d97706',
    '#7c3aed', '#db2777', '#dc2626', '#0f766e',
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
    SUBMITTED: 'Đã gửi xác nhận',
    CONFIRMED_BY_CUSTOMER: 'Khách đã xác nhận',
  };

  const REQUEST_TYPE_LABELS = {
    RENEW: 'Gia hạn',
    AMENDMENT: 'Điều chỉnh',
    TERMINATE: 'Thanh lý',
  };

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  }

  function setSession(token, user) {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function getCachedUser() {
    try {
      const raw = sessionStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function clearSession() {
    // CHỈ xóa sessionStorage (token đăng nhập); GIỮ NGUYÊN localStorage nháp form theo userId!
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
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

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('vi-VN');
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
    return `<span class="badge badge-${escapeHtml(key)}">${escapeHtml(label)}</span>`;
  }

  function requestTypeLabel(type) {
    return REQUEST_TYPE_LABELS[type] || type || '—';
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
      toast.remove();
    }, 3500);
  }

  function renderLoading(message = 'Đang tải dữ liệu...') {
    return `<div class="state-box"><div class="spinner"></div><div>${escapeHtml(message)}</div></div>`;
  }

  function renderEmpty(title, subtitle = '') {
    return `
      <div class="state-box">
        <div class="state-title">${escapeHtml(title)}</div>
        <div>${escapeHtml(subtitle)}</div>
      </div>`;
  }

  function renderError(message, retryAttr = '') {
    const retryBtn = retryAttr
      ? `<button type="button" class="btn btn-outline btn-sm" style="margin-top:12px" ${retryAttr}>Thử lại</button>`
      : '';
    return `
      <div class="state-box">
        <div class="state-title" style="color:var(--danger)">Không thể tải dữ liệu</div>
        <div>${escapeHtml(message)}</div>
        ${retryBtn}
      </div>`;
  }

  function setButtonLoading(btn, isLoading, loadingText = 'Đang xử lý...') {
    if (!btn) return;
    if (isLoading) {
      btn.dataset.originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = loadingText;
    } else {
      btn.disabled = false;
      if (btn.dataset.originalText) {
        btn.textContent = btn.dataset.originalText;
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
    formatDate,
    toInputDate,
    statusBadge,
    requestTypeLabel,
    STATUS_LABELS,
    avatarHtml,
    showToast,
    renderLoading,
    renderEmpty,
    renderError,
    setButtonLoading,
    openModal,
    closeModal,
  };
})();
