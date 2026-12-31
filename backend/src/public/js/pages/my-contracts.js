(function () {
  let currentUser = null;
  let contracts = [];
  let partners = [];
  let requests = [];
  let handovers = [];

  const partnerBanner = document.getElementById('my-partner-banner');
  const kpiRoot = document.getElementById('my-kpis');
  const grid = document.getElementById('my-contracts-grid');
  const reqWrap = document.getElementById('my-requests-wrap');
  const handoverWrap = document.getElementById('my-handovers-wrap');
  const searchInput = document.getElementById('my-search');
  const statusSelect = document.getElementById('my-status');
  const editReqForm = document.getElementById('edit-req-form');
  const createReqForm = document.getElementById('create-req-form');
  const myReqDraftBanner = document.getElementById('my-req-draft-banner');

  function activateTab(tab) {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    document.getElementById('tab-my-contracts').classList.toggle('hidden', tab !== 'contracts');
    document.getElementById('tab-my-requests').classList.toggle('hidden', tab !== 'requests');
    document.getElementById('tab-my-handovers').classList.toggle('hidden', tab !== 'handovers');
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
  });

  function syncCreateRenewVisibility() {
    const isRenew = document.getElementById('cr-type').value === 'RENEW';
    document.getElementById('cr-enddate-group').classList.toggle('hidden', !isRenew);
    document.getElementById('cr-proposedEndDate').required = isRenew;
  }

  function createReqDraftScope() {
    return 'request:portal';
  }

  function readCreateReqFields() {
    return {
      contractId: document.getElementById('cr-contractId').value,
      requestType: document.getElementById('cr-type').value,
      proposedEndDate: document.getElementById('cr-proposedEndDate').value,
      reason: document.getElementById('cr-reason').value,
    };
  }

  const savePortalDraft = CDDraft.createDebouncedSaver(() => {
    if (!currentUser) return;
    const fields = readCreateReqFields();
    if (CDDraft.hasMeaningfulData({ proposedEndDate: fields.proposedEndDate, reason: fields.reason })) {
      CDDraft.saveDraft(currentUser._id, createReqDraftScope(), fields);
    }
  }, 400);

  ['cr-contractId', 'cr-type', 'cr-proposedEndDate', 'cr-reason'].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener('input', savePortalDraft);
    el.addEventListener('change', () => {
      if (id === 'cr-type') syncCreateRenewVisibility();
      savePortalDraft();
    });
  });

  document.getElementById('btn-clear-my-req-draft').addEventListener('click', () => {
    if (!currentUser) return;
    CDDraft.clearDraft(currentUser._id, createReqDraftScope());
    myReqDraftBanner.classList.add('hidden');
    document.getElementById('cr-proposedEndDate').value = '';
    document.getElementById('cr-reason').value = '';
    CD.showToast('Đã xóa bản nháp tạm.', 'info');
  });

  document.getElementById('er-type').addEventListener('change', () => {
    const isRenew = document.getElementById('er-type').value === 'RENEW';
    document.getElementById('er-enddate-group').classList.toggle('hidden', !isRenew);
    document.getElementById('er-proposedEndDate').required = isRenew;
  });

  function eligibleContractsForRequest() {
    return contracts.filter((c) => ['ACTIVE', 'EXPIRING_SOON', 'EXPIRED'].includes(c.status));
  }

  function openCreateRequestModal(preselectedContractId = '') {
    const eligible = eligibleContractsForRequest();
    if (eligible.length === 0) {
      CD.showToast('Hiện chưa có hợp đồng hiệu lực/sắp hết hạn để gửi yêu cầu.', 'info');
      return;
    }

    const contractSel = document.getElementById('cr-contractId');
    contractSel.innerHTML = eligible
      .map(
        (c) =>
          `<option value="${c._id}">${CD.escapeHtml(c.contractCode)} — ${CD.escapeHtml(c.title)} (hết hạn ${CD.formatDate(c.endDate)})</option>`
      )
      .join('');

    const typeSel = document.getElementById('cr-type');
    const opts =
      currentUser.role === 'STAFF'
        ? ['RENEW', 'AMENDMENT']
        : ['RENEW', 'AMENDMENT', 'TERMINATE'];
    typeSel.innerHTML = opts
      .map((t) => `<option value="${t}">${CD.requestTypeLabel(t)} (${t})</option>`)
      .join('');

    const saved = CDDraft.loadDraft(currentUser._id, createReqDraftScope());
    if (saved && CDDraft.hasMeaningfulData({ proposedEndDate: saved.data?.proposedEndDate, reason: saved.data?.reason })) {
      if (preselectedContractId && eligible.some((c) => c._id === preselectedContractId)) {
        contractSel.value = preselectedContractId;
      } else if (saved.data.contractId && eligible.some((c) => c._id === saved.data.contractId)) {
        contractSel.value = saved.data.contractId;
      }
      if (saved.data.requestType && opts.includes(saved.data.requestType)) {
        typeSel.value = saved.data.requestType;
      }
      document.getElementById('cr-proposedEndDate').value = saved.data.proposedEndDate || '';
      document.getElementById('cr-reason').value = saved.data.reason || '';
      myReqDraftBanner.classList.remove('hidden');
    } else {
      if (preselectedContractId && eligible.some((c) => c._id === preselectedContractId)) {
        contractSel.value = preselectedContractId;
      }
      document.getElementById('cr-proposedEndDate').value = '';
      document.getElementById('cr-reason').value = '';
      myReqDraftBanner.classList.add('hidden');
    }

    syncCreateRenewVisibility();
    CD.openModal('create-req-modal');
  }

  function renderPartnerBanner() {
    if (currentUser.role === 'ADMIN' || partners.length === 0) {
      partnerBanner.classList.add('hidden');
      return;
    }

    const p = partners[0];
    partnerBanner.classList.remove('hidden');
    partnerBanner.innerHTML = `
      <div class="card-body" style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap">
        <div class="cell-flex">
          ${CD.avatarHtml(p.companyName)}
          <div>
            <div class="cell-main" style="font-size:15px">${CD.escapeHtml(p.companyName)}</div>
            <div class="cell-sub">MST: ${CD.escapeHtml(p.taxCode)} · Liên hệ: ${CD.escapeHtml(p.contactPerson)} (${CD.escapeHtml(p.phone)})</div>
          </div>
        </div>
        <div class="cell-sub" style="text-align:right">
          <div>${currentUser.role === 'CUSTOMER' ? 'Nhân viên phụ trách' : 'Tài khoản khách hàng'}</div>
          <strong style="color:var(--text)">${
            currentUser.role === 'CUSTOMER'
              ? CD.escapeHtml(p.assignedStaffId?.name || '—')
              : CD.escapeHtml(p.customerUserId?.name || '—')
          }</strong>
          <div>${
            currentUser.role === 'CUSTOMER'
              ? CD.escapeHtml(p.assignedStaffId?.email || '')
              : CD.escapeHtml(p.customerUserId?.email || '')
          }</div>
        </div>
      </div>`;
  }

  function renderKpis(summary) {
    const k = summary.kpis;
    kpiRoot.innerHTML = `
      <div class="kpi-card kpi-accent-blue animate-in" style="--delay:0ms">
        <div class="kpi-label">Hợp đồng của tôi</div>
        <div class="kpi-value" data-countup="${k.totalContracts}">0</div>
        <div class="kpi-sub">Đang hiệu lực: ${k.activeContracts}</div>
      </div>
      <div class="kpi-card kpi-accent-orange animate-in" style="--delay:50ms">
        <div class="kpi-label">Sắp hết hạn (≤ 30 ngày)</div>
        <div class="kpi-value" data-countup="${k.expiringSoonContracts}">0</div>
        <div class="kpi-sub">Cần xem xét gia hạn</div>
      </div>
      <div class="kpi-card kpi-accent-amber animate-in" style="--delay:100ms">
        <div class="kpi-label">Yêu cầu đang chờ duyệt</div>
        <div class="kpi-value" data-countup="${k.pendingRequests}">0</div>
        <div class="kpi-sub">Đồng bộ trực tiếp với Mobile</div>
      </div>
      <div class="kpi-card kpi-accent-green animate-in" style="--delay:150ms">
        <div class="kpi-label">Bàn giao chờ xác nhận</div>
        <div class="kpi-value" data-countup="${k.submittedHandovers}">0</div>
        <div class="kpi-sub">Vai trò: ${CD.escapeHtml(CD.roleLabel(currentUser.role))}</div>
      </div>`;

    kpiRoot.querySelectorAll('[data-countup]').forEach((el) => {
      CD.animateCountUp(el, Number(el.dataset.countup), (v) => String(Math.round(v)));
    });
  }

  function renderContracts() {
    if (contracts.length === 0) {
      grid.className = '';
      grid.innerHTML = `<div class="card">${CD.renderEmpty('Chưa có hợp đồng nào', 'Dữ liệu đồng bộ trực tiếp từ MongoDB Atlas.')}</div>`;
      return;
    }

    grid.className = 'grid-3';
    grid.innerHTML = contracts
      .map((c) => {
        const canReq =
          ['STAFF', 'CUSTOMER'].includes(currentUser.role) &&
          ['ACTIVE', 'EXPIRING_SOON', 'EXPIRED'].includes(c.status);
        const pendingHandovers = handovers.filter(
          (h) => String(h.contractId) === String(c._id) && h.status === 'SUBMITTED'
        ).length;
        const hasPendingReq = requests.some(
          (r) => String(r.contractId?._id || r.contractId) === String(c._id) && r.status === 'PENDING'
        );

        return `
          <article class="contract-card">
            <div class="contract-card-head">
              <div style="min-width:0">
                <div class="contract-card-code">${CD.escapeHtml(c.contractCode)} · v${c.version || 1}</div>
                <h3 class="contract-card-title">${CD.escapeHtml(c.title)}</h3>
              </div>
              ${CD.statusBadge(c.status)}
            </div>
            <div class="cell-flex">
              ${CD.avatarHtml(c.partnerId?.companyName || 'DT', true)}
              <div>
                <div class="cell-main">${CD.escapeHtml(c.partnerId?.companyName || '—')}</div>
                <div class="cell-sub">Phụ trách: ${CD.escapeHtml(c.assignedStaffId?.name || '—')}</div>
              </div>
            </div>
            <div class="contract-card-meta">
              <div>
                <div class="cell-sub">Giá trị</div>
                <strong>${CD.formatVND(c.value)}</strong>
              </div>
              <div>
                <div class="cell-sub">Hết hạn</div>
                <strong>${CD.formatDate(c.endDate)}</strong>
              </div>
            </div>
            ${
              pendingHandovers > 0 || hasPendingReq
                ? `<div class="actions-row">
                    ${pendingHandovers > 0 ? `<span class="badge badge-submitted">${pendingHandovers} bàn giao chờ xác nhận</span>` : ''}
                    ${hasPendingReq ? `<span class="badge badge-pending">Đang có yêu cầu PENDING</span>` : ''}
                  </div>`
                : ''
            }
            <div class="actions-row" style="margin-top:auto">
              <a class="btn btn-outline btn-sm" style="flex:1" href="/contracts/${c._id}">Chi tiết & Bàn giao</a>
              ${
                canReq
                  ? `<button type="button" class="btn btn-primary btn-sm" data-quick-req="${c._id}">+ Yêu cầu</button>`
                  : ''
              }
            </div>
          </article>`;
      })
      .join('');

    grid.querySelectorAll('[data-quick-req]').forEach((btn) => {
      btn.addEventListener('click', () => openCreateRequestModal(btn.dataset.quickReq));
    });
  }

  function renderRequests() {
    if (requests.length === 0) {
      reqWrap.innerHTML = CD.renderEmpty('Chưa có yêu cầu nào', 'Nhấn "+ Gửi yêu cầu" để tạo đề nghị gia hạn, điều chỉnh hoặc thanh lý.');
      return;
    }

    reqWrap.innerHTML = `
      <div class="table-wrap">
        <table class="responsive-table">
          <thead>
            <tr>
              <th>Hợp đồng</th>
              <th>Loại</th>
              <th>Người gửi</th>
              <th>Nội dung</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${requests
              .map((r) => {
                const isOwner = String(r.requestedBy?._id || r.requestedBy) === String(currentUser._id);
                return `
                  <tr>
                    <td data-label="Hợp đồng">
                      <a class="code-pill" href="/contracts/${r.contractId?._id}">${CD.escapeHtml(r.contractId?.contractCode || '—')}</a>
                      <div class="cell-sub" style="margin-top:3px">${CD.formatDate(r.createdAt)}</div>
                    </td>
                    <td data-label="Loại"><span class="badge badge-version">${CD.escapeHtml(CD.requestTypeLabel(r.requestType))}</span></td>
                    <td data-label="Người gửi">
                      <div class="cell-main">${CD.escapeHtml(r.requestedBy?.name || '—')}</div>
                      <div class="cell-sub">${CD.escapeHtml(CD.roleLabel(r.requesterRole))}</div>
                    </td>
                    <td style="max-width:320px" data-label="Nội dung">
                      <div>${CD.escapeHtml(r.reason)}</div>
                      ${r.proposedEndDate ? `<div class="cell-sub" style="color:var(--primary)">Hạn đề xuất: ${CD.formatDate(r.proposedEndDate)}</div>` : ''}
                      ${r.reviewNote ? `<div class="cell-sub">Phản hồi Admin: ${CD.escapeHtml(r.reviewNote)}</div>` : ''}
                    </td>
                    <td data-label="Trạng thái">${CD.statusBadge(r.status)}</td>
                    <td class="td-actions" data-label="Thao tác">
                      ${
                        isOwner && r.status === 'PENDING'
                          ? `<div class="actions-row">
                              <button type="button" class="btn btn-outline btn-sm" data-edit-req="${r._id}">Sửa</button>
                              <button type="button" class="btn btn-danger btn-sm" data-del-req="${r._id}">Xóa</button>
                            </div>`
                          : '<span class="cell-sub">' + (r.status === 'PENDING' ? 'Chờ Admin duyệt' : '—') + '</span>'
                      }
                    </td>
                  </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>`;

    reqWrap.querySelectorAll('[data-edit-req]').forEach((btn) => {
      btn.addEventListener('click', () => openEditReq(btn.dataset.editReq));
    });
    reqWrap.querySelectorAll('[data-del-req]').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteReq(btn.dataset.delReq));
    });
  }

  function renderHandovers() {
    document.getElementById('my-handovers-count').textContent = `${handovers.length} mốc bàn giao`;
    if (handovers.length === 0) {
      handoverWrap.innerHTML = CD.renderEmpty('Chưa có mốc bàn giao nào', 'Khi nhân viên cập nhật tiến độ bàn giao, danh sách sẽ hiển thị tại đây.');
      return;
    }

    handoverWrap.innerHTML = `
      <div class="table-wrap">
        <table class="responsive-table">
          <thead>
            <tr>
              <th>Hợp đồng</th>
              <th>Mốc bàn giao</th>
              <th>Ghi chú & Minh chứng</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${handovers
              .map(
                (h) => `
              <tr>
                <td data-label="Hợp đồng">
                  <a class="code-pill" href="/contracts/${h.contractId}">${CD.escapeHtml(h.contractCode || '—')}</a>
                  <div class="cell-sub" style="margin-top:3px">${CD.formatDate(h.updatedAt)}</div>
                </td>
                <td class="cell-main" data-label="Mốc bàn giao">${CD.escapeHtml(h.milestoneTitle)}</td>
                <td style="max-width:300px" data-label="Ghi chú">
                  <div>${CD.escapeHtml(h.note || '—')}</div>
                  ${h.evidenceUrl ? `<a href="${CD.escapeHtml(h.evidenceUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:12px">Xem minh chứng ↗</a>` : ''}
                </td>
                <td data-label="Trạng thái">${CD.statusBadge(h.status)}</td>
                <td class="td-actions" data-label="Thao tác">
                  ${
                    currentUser.role === 'CUSTOMER' && h.status === 'SUBMITTED'
                      ? `<button type="button" class="btn btn-success btn-sm" data-confirm-h="${h._id}">Xác nhận đã nhận</button>`
                      : `<a class="btn btn-outline btn-sm" href="/contracts/${h.contractId}">Chi tiết</a>`
                  }
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`;

    handoverWrap.querySelectorAll('[data-confirm-h]').forEach((btn) => {
      btn.addEventListener('click', () => handleConfirmHandover(btn, btn.dataset.confirmH));
    });
  }

  async function handleConfirmHandover(btn, handoverId) {
    CD.setButtonLoading(btn, true, 'Đang xác nhận...');
    try {
      await CD.apiFetch(`/api/handovers/${handoverId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CONFIRMED_BY_CUSTOMER' }),
      });
      CD.showToast('Đã xác nhận đã nhận bàn giao!', 'success');
      await loadAll();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  }

  function openEditReq(id) {
    const r = requests.find((item) => item._id === id);
    if (!r) return;
    document.getElementById('er-id').value = id;

    const sel = document.getElementById('er-type');
    const opts = currentUser.role === 'STAFF'
      ? ['RENEW', 'AMENDMENT']
      : ['RENEW', 'AMENDMENT', 'TERMINATE'];
    sel.innerHTML = opts.map((t) => `<option value="${t}" ${t === r.requestType ? 'selected' : ''}>${CD.requestTypeLabel(t)}</option>`).join('');

    const isRenew = sel.value === 'RENEW';
    document.getElementById('er-enddate-group').classList.toggle('hidden', !isRenew);
    document.getElementById('er-proposedEndDate').required = isRenew;
    document.getElementById('er-proposedEndDate').value = CD.toInputDate(r.proposedEndDate);
    document.getElementById('er-reason').value = r.reason || '';

    CD.openModal('edit-req-modal');
  }

  async function handleDeleteReq(id) {
    if (!window.confirm('Xóa yêu cầu đang chờ duyệt này?')) return;
    try {
      await CD.apiFetch(`/api/requests/${id}`, { method: 'DELETE' });
      CD.showToast('Đã xóa yêu cầu.', 'success');
      await loadAll();
    } catch (err) {
      CD.showToast(err.message, 'error');
    }
  }

  async function loadHandoversForContracts(list) {
    if (!list || list.length === 0) {
      handovers = [];
      return;
    }
    const groups = await Promise.all(
      list.map(async (c) => {
        const items = (await CD.apiFetch(`/api/contracts/${c._id}/handovers`)) || [];
        return items.map((h) => Object.assign({}, h, { contractCode: c.contractCode }));
      })
    );
    handovers = groups.flat().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  async function loadContractsOnly() {
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('q', searchInput.value.trim());
    if (statusSelect.value) params.set('status', statusSelect.value);
    const data = await CD.apiFetch(`/api/contracts?${params.toString()}`);
    contracts = data?.items || [];
    await loadHandoversForContracts(contracts);
    renderContracts();
    renderHandovers();
  }

  async function loadAll() {
    grid.className = '';
    grid.innerHTML = CD.renderSkeleton('cards');
    try {
      const [summary, reqData, pData] = await Promise.all([
        CD.apiFetch('/api/dashboard/summary'),
        CD.apiFetch('/api/requests'),
        CD.apiFetch('/api/partners'),
      ]);
      partners = pData || [];
      requests = reqData?.items || [];
      await loadContractsOnly();
      renderPartnerBanner();
      renderKpis(summary);
      renderRequests();
    } catch (err) {
      grid.className = '';
      grid.innerHTML = `<div class="card">${CD.renderError(err.message, 'onclick="window.__reloadMy()"')}</div>`;
    }
  }

  createReqForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-cr');
    const body = readCreateReqFields();
    if (body.requestType !== 'RENEW') delete body.proposedEndDate;

    CD.setButtonLoading(btn, true, 'Đang gửi...');
    try {
      await CD.apiFetch('/api/requests', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      CDDraft.clearDraft(currentUser._id, createReqDraftScope());
      myReqDraftBanner.classList.add('hidden');
      CD.closeModal('create-req-modal');
      CD.showToast('Đã gửi yêu cầu thành công!', 'success');
      await loadAll();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  });

  editReqForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('er-id').value;
    const btn = document.getElementById('btn-save-er');
    const body = {
      requestType: document.getElementById('er-type').value,
      reason: document.getElementById('er-reason').value.trim(),
    };
    if (body.requestType === 'RENEW') {
      body.proposedEndDate = document.getElementById('er-proposedEndDate').value;
    }

    CD.setButtonLoading(btn, true, 'Đang lưu...');
    try {
      await CD.apiFetch(`/api/requests/${id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      CD.closeModal('edit-req-modal');
      CD.showToast('Đã cập nhật yêu cầu.', 'success');
      await loadAll();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  });

  document.getElementById('btn-my-create-req').addEventListener('click', () => openCreateRequestModal());
  document.getElementById('btn-tab-create-req').addEventListener('click', () => openCreateRequestModal());
  document.getElementById('btn-my-refresh').addEventListener('click', loadAll);
  statusSelect.addEventListener('change', loadContractsOnly);
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loadContractsOnly();
  });
  window.__reloadMy = loadAll;

  CDInitPage(['ADMIN', 'STAFF', 'CUSTOMER'], async (user) => {
    currentUser = user;
    if (['ADMIN', 'STAFF'].includes(user.role)) {
      document.getElementById('btn-my-new').classList.remove('hidden');
    }
    if (['STAFF', 'CUSTOMER'].includes(user.role)) {
      document.getElementById('btn-my-create-req').classList.remove('hidden');
      document.getElementById('btn-tab-create-req').classList.remove('hidden');
    }

    const initialTab = new URLSearchParams(window.location.search).get('tab');
    if (['contracts', 'requests', 'handovers'].includes(initialTab)) {
      activateTab(initialTab);
    }
    await loadAll();
  });
})();
