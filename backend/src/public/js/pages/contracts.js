(function () {
  let contracts = [];
  let partners = [];
  let currentUser = null;
  let editingContractId = '';
  let currentPage = 1;
  let totalPages = 1;
  let totalItems = 0;

  const wrap = document.getElementById('contracts-table-wrap');
  const paginationEl = document.getElementById('contracts-pagination');
  const form = document.getElementById('contract-form');
  const draftBanner = document.getElementById('contract-draft-banner');
  const searchInput = document.getElementById('filter-q');
  const statusSelect = document.getElementById('filter-status');
  const partnerSelect = document.getElementById('filter-partner');

  function draftScope() {
    return editingContractId ? `contract:${editingContractId}` : 'contract:new';
  }

  function readFormFields() {
    return {
      contractCode: document.getElementById('c-code').value,
      partnerId: document.getElementById('c-partnerId').value,
      title: document.getElementById('c-title').value,
      value: document.getElementById('c-value').value,
      startDate: document.getElementById('c-startDate').value,
      endDate: document.getElementById('c-endDate').value,
      termsSummary: document.getElementById('c-termsSummary').value,
    };
  }

  function applyFormFields(data) {
    if (!data) return;
    if (data.contractCode !== undefined) document.getElementById('c-code').value = data.contractCode;
    if (data.partnerId !== undefined) document.getElementById('c-partnerId').value = data.partnerId;
    if (data.title !== undefined) document.getElementById('c-title').value = data.title;
    if (data.value !== undefined) document.getElementById('c-value').value = data.value;
    if (data.startDate !== undefined) document.getElementById('c-startDate').value = data.startDate;
    if (data.endDate !== undefined) document.getElementById('c-endDate').value = data.endDate;
    if (data.termsSummary !== undefined) document.getElementById('c-termsSummary').value = data.termsSummary;
  }

  const debouncedSave = CDDraft.createDebouncedSaver(() => {
    if (!currentUser) return;
    const fields = readFormFields();
    if (CDDraft.hasMeaningfulData(fields)) {
      CDDraft.saveDraft(currentUser._id, draftScope(), fields);
    }
  }, 400);

  ['c-code', 'c-partnerId', 'c-title', 'c-value', 'c-startDate', 'c-endDate', 'c-termsSummary'].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener('input', debouncedSave);
    el.addEventListener('change', debouncedSave);
  });

  document.getElementById('btn-clear-contract-draft').addEventListener('click', () => {
    if (!currentUser) return;
    CDDraft.clearDraft(currentUser._id, draftScope());
    draftBanner.classList.add('hidden');
    form.reset();
    document.getElementById('c-id').value = editingContractId;
    CD.showToast('Đã xóa bản nháp tạm.', 'info');
  });

  function populatePartnerDropdowns() {
    partnerSelect.innerHTML =
      '<option value="">Tất cả đối tác</option>' +
      partners.map((p) => `<option value="${p._id}">${CD.escapeHtml(p.companyName)}</option>`).join('');

    document.getElementById('c-partnerId').innerHTML = partners
      .map((p) => `<option value="${p._id}">${CD.escapeHtml(p.companyName)}</option>`)
      .join('');
  }

  function renderPagination() {
    if (totalItems === 0) {
      paginationEl.classList.add('hidden');
      return;
    }
    paginationEl.classList.remove('hidden');
    paginationEl.innerHTML = `
      <span class="cell-sub">Trang <strong>${currentPage}</strong> / ${totalPages} · Tổng <strong>${totalItems}</strong> hợp đồng</span>
      <div class="pagination">
        <button type="button" class="btn btn-outline btn-sm" id="btn-prev-page" ${currentPage <= 1 ? 'disabled' : ''}>← Trước</button>
        <button type="button" class="btn btn-outline btn-sm" id="btn-next-page" ${currentPage >= totalPages ? 'disabled' : ''}>Sau →</button>
      </div>`;

    document.getElementById('btn-prev-page')?.addEventListener('click', () => {
      if (currentPage > 1) loadContracts(currentPage - 1);
    });
    document.getElementById('btn-next-page')?.addEventListener('click', () => {
      if (currentPage < totalPages) loadContracts(currentPage + 1);
    });
  }

  function render() {
    document.getElementById('contracts-count').textContent = `${totalItems} hợp đồng`;
    if (contracts.length === 0) {
      wrap.innerHTML = CD.renderEmpty('Không tìm thấy hợp đồng phù hợp', 'Thử thay đổi từ khóa hoặc bộ lọc trạng thái.');
      renderPagination();
      return;
    }

    wrap.innerHTML = `
      <div class="table-wrap">
        <table class="responsive-table">
          <thead>
            <tr>
              <th>Mã HĐ</th>
              <th>Tên hợp đồng</th>
              <th>Đối tác</th>
              <th>Nhân viên phụ trách</th>
              <th>Giá trị</th>
              <th>Thời hạn</th>
              <th>Phiên bản</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${contracts
              .map(
                (c) => `
              <tr>
                <td class="code-cell" data-label="Mã HĐ"><a href="/contracts/${c._id}" class="code-pill">${CD.escapeHtml(c.contractCode)}</a></td>
                <td style="min-width:210px" data-label="Tên hợp đồng">
                  <a href="/contracts/${c._id}" class="cell-main">${CD.escapeHtml(c.title)}</a>
                </td>
                <td style="min-width:170px" data-label="Đối tác">
                  <div class="cell-flex">
                    ${CD.avatarHtml(c.partnerId?.companyName || 'DT', true)}
                    <div class="cell-main">${CD.escapeHtml(c.partnerId?.companyName || '—')}</div>
                  </div>
                </td>
                <td class="nowrap" data-label="Phụ trách">
                  <div>${CD.escapeHtml(c.assignedStaffId?.name || '—')}</div>
                  <div class="cell-sub">${CD.escapeHtml(c.assignedStaffId?.email || '')}</div>
                </td>
                <td class="nowrap" data-label="Giá trị"><strong>${CD.formatVND(c.value)}</strong></td>
                <td class="nowrap" data-label="Thời hạn">
                  <div>${CD.formatDate(c.startDate)} → ${CD.formatDate(c.endDate)}</div>
                </td>
                <td class="nowrap" data-label="Phiên bản"><span class="badge badge-version">v${c.version || 1}</span></td>
                <td class="nowrap" data-label="Trạng thái">${CD.statusBadge(c.status)}</td>
                <td class="nowrap td-actions" data-label="Thao tác">
                  <div class="actions-row">
                    <a class="btn btn-outline btn-sm" href="/contracts/${c._id}">Chi tiết</a>
                    ${
                      c.status === 'DRAFT' && ['ADMIN', 'STAFF'].includes(currentUser.role)
                        ? `<button type="button" class="btn btn-outline btn-sm" data-edit="${c._id}">Sửa</button>
                           <button type="button" class="btn btn-danger btn-sm" data-del="${c._id}">Xóa</button>`
                        : ''
                    }
                  </div>
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`;

    wrap.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => openEditModal(btn.dataset.edit));
    });
    wrap.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => handleDelete(btn.dataset.del));
    });
    renderPagination();
  }

  function openNewModal() {
    editingContractId = '';
    form.reset();
    document.getElementById('c-id').value = '';
    document.getElementById('contract-modal-title').textContent = 'Soạn thảo hợp đồng mới (DRAFT)';
    populatePartnerDropdowns();

    const saved = CDDraft.loadDraft(currentUser._id, draftScope());
    if (saved && CDDraft.hasMeaningfulData(saved.data)) {
      applyFormFields(saved.data);
      draftBanner.classList.remove('hidden');
    } else {
      draftBanner.classList.add('hidden');
    }

    CD.openModal('contract-modal');
  }

  function openEditModal(id) {
    const c = contracts.find((item) => item._id === id);
    if (!c) return;
    editingContractId = id;
    document.getElementById('c-id').value = id;
    document.getElementById('contract-modal-title').textContent = `Chỉnh sửa nháp: ${c.contractCode}`;
    populatePartnerDropdowns();

    applyFormFields({
      contractCode: c.contractCode,
      partnerId: c.partnerId?._id || c.partnerId,
      title: c.title,
      value: c.value,
      startDate: CD.toInputDate(c.startDate),
      endDate: CD.toInputDate(c.endDate),
      termsSummary: c.termsSummary || '',
    });

    const saved = CDDraft.loadDraft(currentUser._id, draftScope());
    if (saved && CDDraft.hasMeaningfulData(saved.data)) {
      applyFormFields(saved.data);
      draftBanner.classList.remove('hidden');
    } else {
      draftBanner.classList.add('hidden');
    }

    CD.openModal('contract-modal');
  }

  async function handleDelete(id) {
    const c = contracts.find((item) => item._id === id);
    if (!window.confirm(`Xóa bản nháp hợp đồng "${c?.contractCode || ''}"?`)) return;
    try {
      await CD.apiFetch(`/api/contracts/${id}`, { method: 'DELETE' });
      CD.showToast('Đã xóa bản nháp hợp đồng.', 'success');
      await loadContracts(currentPage);
    } catch (err) {
      CD.showToast(err.message, 'error');
    }
  }

  async function loadContracts(page = 1) {
    wrap.innerHTML = CD.renderSkeleton('table');
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '10');
    if (searchInput.value.trim()) params.set('q', searchInput.value.trim());
    if (statusSelect.value) params.set('status', statusSelect.value);
    if (partnerSelect.value) params.set('partnerId', partnerSelect.value);

    try {
      const data = await CD.apiFetch(`/api/contracts?${params.toString()}`);
      contracts = data?.items || [];
      currentPage = data?.page || 1;
      totalPages = data?.totalPages || 1;
      totalItems = data?.total || contracts.length;
      render();
    } catch (err) {
      wrap.innerHTML = CD.renderError(err.message, 'onclick="window.__reloadContracts()"');
    }
  }

  async function init(user) {
    currentUser = user;
    if (user.role === 'CUSTOMER') {
      document.getElementById('btn-new-contract').classList.add('hidden');
    }

    try {
      partners = (await CD.apiFetch('/api/partners')) || [];
      populatePartnerDropdowns();
    } catch (err) {
      CD.showToast(err.message, 'error');
    }

    await loadContracts(1);
  }

  document.getElementById('btn-new-contract').addEventListener('click', openNewModal);
  document.getElementById('btn-search-contracts').addEventListener('click', () => loadContracts(1));
  document.getElementById('btn-reset-contracts').addEventListener('click', () => {
    searchInput.value = '';
    statusSelect.value = '';
    partnerSelect.value = '';
    loadContracts(1);
  });
  statusSelect.addEventListener('change', () => loadContracts(1));
  partnerSelect.addEventListener('change', () => loadContracts(1));
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loadContracts(1);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-contract');
    const body = readFormFields();
    body.value = Number(body.value);

    CD.setButtonLoading(btn, true, 'Đang lưu...');
    try {
      await CD.apiFetch(editingContractId ? `/api/contracts/${editingContractId}` : '/api/contracts', {
        method: editingContractId ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      });
      CDDraft.clearDraft(currentUser._id, draftScope());
      draftBanner.classList.add('hidden');
      CD.closeModal('contract-modal');
      CD.showToast(
        editingContractId ? 'Đã cập nhật bản nháp hợp đồng.' : 'Đã tạo bản nháp hợp đồng mới.',
        'success'
      );
      await loadContracts(1);
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  });

  window.__reloadContracts = () => loadContracts(currentPage);
  CDInitPage(['ADMIN', 'STAFF', 'CUSTOMER'], init);
})();
