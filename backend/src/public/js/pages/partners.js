(function () {
  let partners = [];
  let users = [];

  const kpiRoot = document.getElementById('partner-kpis');
  const partnersWrap = document.getElementById('partners-table-wrap');
  const usersWrap = document.getElementById('users-table-wrap');
  const partnerForm = document.getElementById('partner-form');
  const userForm = document.getElementById('user-form');
  const partnerSearch = document.getElementById('partner-search');
  const partnerStatusFilter = document.getElementById('partner-status-filter');
  const userSearch = document.getElementById('user-search');
  const userRoleFilter = document.getElementById('user-role-filter');

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      document.getElementById('tab-partners').classList.toggle('hidden', tab !== 'partners');
      document.getElementById('tab-users').classList.toggle('hidden', tab !== 'users');
    });
  });

  function renderKpis() {
    const activePartners = partners.filter((p) => (p.activeContractCount || 0) > 0).length;
    const totalTxValue = partners.reduce((sum, p) => sum + (p.totalContractValue || 0), 0);
    const staffCount = users.filter((u) => u.role === 'STAFF').length;

    kpiRoot.innerHTML = `
      <div class="kpi-card kpi-accent-blue animate-in" style="--delay:0ms">
        <div class="kpi-label">Tổng số đối tác</div>
        <div class="kpi-value" data-countup="${partners.length}">0</div>
        <div class="kpi-sub">Đang hợp tác hiệu lực: <strong>${activePartners}</strong></div>
      </div>
      <div class="kpi-card kpi-accent-green animate-in" style="--delay:50ms">
        <div class="kpi-label">Tổng giá trị giao dịch</div>
        <div class="kpi-value compact" data-countup-vnd="${totalTxValue}">0 ₫</div>
        <div class="kpi-sub">Cộng dồn từ các hợp đồng thực tế</div>
      </div>
      <div class="kpi-card kpi-accent-indigo animate-in" style="--delay:100ms">
        <div class="kpi-label">Tổng tài khoản</div>
        <div class="kpi-value" data-countup="${users.length}">0</div>
        <div class="kpi-sub">Hoạt động: ${users.filter((u) => u.isActive).length} tài khoản</div>
      </div>
      <div class="kpi-card kpi-accent-amber animate-in" style="--delay:150ms">
        <div class="kpi-label">Nhân viên phụ trách</div>
        <div class="kpi-value" data-countup="${staffCount}">0</div>
        <div class="kpi-sub">Khách hàng: ${users.filter((u) => u.role === 'CUSTOMER').length} tài khoản</div>
      </div>`;

    kpiRoot.querySelectorAll('[data-countup]').forEach((el) => {
      CD.animateCountUp(el, Number(el.dataset.countup), (v) => String(Math.round(v)));
    });
    kpiRoot.querySelectorAll('[data-countup-vnd]').forEach((el) => {
      CD.animateCountUp(el, Number(el.dataset.countupVnd), (v) => CD.formatCompactVND(v));
    });
  }

  function populateUserDropdowns(selectedCustomerId = '', selectedStaffId = '') {
    const customers = users.filter((u) => u.role === 'CUSTOMER');
    const staffs = users.filter((u) => u.role === 'STAFF');

    const custSel = document.getElementById('p-customerUserId');
    custSel.innerHTML = customers
      .map(
        (u) =>
          `<option value="${u._id}" ${u._id === selectedCustomerId ? 'selected' : ''}>${CD.escapeHtml(u.name)} (${CD.escapeHtml(u.email)})</option>`
      )
      .join('');

    const staffSel = document.getElementById('p-assignedStaffId');
    staffSel.innerHTML = staffs
      .map(
        (u) =>
          `<option value="${u._id}" ${u._id === selectedStaffId ? 'selected' : ''}>${CD.escapeHtml(u.name)} (${CD.escapeHtml(u.email)})</option>`
      )
      .join('');
  }

  function getFilteredPartners() {
    const q = (partnerSearch.value || '').trim().toLowerCase();
    const st = partnerStatusFilter.value;
    return partners.filter((p) => {
      if (q) {
        const hay = `${p.companyName} ${p.taxCode} ${p.contactPerson} ${p.email} ${p.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (st === 'ACTIVE' && (p.activeContractCount || 0) === 0) return false;
      if (st === 'HAS_CONTRACTS' && (p.contractCount || 0) === 0) return false;
      if (st === 'NEW' && (p.contractCount || 0) > 0) return false;
      return true;
    });
  }

  function renderPartners() {
    const list = getFilteredPartners();
    document.getElementById('partners-count').textContent = `${list.length} đối tác`;
    if (list.length === 0) {
      partnersWrap.innerHTML = CD.renderEmpty('Không tìm thấy đối tác phù hợp', 'Thử thay đổi từ khóa hoặc nhấn "+ Thêm đối tác" để tạo mới.');
      return;
    }

    partnersWrap.innerHTML = `
      <div class="table-wrap">
        <table class="responsive-table">
          <thead>
            <tr>
              <th>Công ty đối tác</th>
              <th>MST & Liên hệ</th>
              <th>Số HĐ</th>
              <th>Tổng giá trị GD</th>
              <th>Trạng thái hợp tác</th>
              <th>Phụ trách (STAFF)</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map((p) => {
                const coopBadge =
                  (p.activeContractCount || 0) > 0
                    ? '<span class="badge badge-active"><span class="badge-dot"></span>Đang hợp tác</span>'
                    : (p.contractCount || 0) > 0
                    ? '<span class="badge badge-pending"><span class="badge-dot"></span>Đang triển khai</span>'
                    : '<span class="badge badge-draft"><span class="badge-dot"></span>Chưa có HĐ</span>';
                return `
                  <tr>
                    <td style="min-width:210px" data-label="Đối tác">
                      <div class="cell-flex">
                        ${CD.avatarHtml(p.companyName, true)}
                        <div>
                          <div class="cell-main">${CD.escapeHtml(p.companyName)}</div>
                          <div class="cell-sub">${CD.escapeHtml(p.email)}</div>
                        </div>
                      </div>
                    </td>
                    <td class="nowrap" data-label="MST & Liên hệ">
                      <div class="cell-main">${CD.escapeHtml(p.taxCode)}</div>
                      <div class="cell-sub">${CD.escapeHtml(p.contactPerson)} · ${CD.escapeHtml(p.phone)}</div>
                    </td>
                    <td class="nowrap" data-label="Số hợp đồng"><strong>${p.contractCount || 0}</strong> hợp đồng</td>
                    <td class="nowrap" data-label="Tổng giá trị"><strong>${CD.formatVND(p.totalContractValue || 0)}</strong></td>
                    <td class="nowrap" data-label="Trạng thái">${coopBadge}</td>
                    <td class="nowrap" data-label="Phụ trách">
                      <div class="cell-main">${CD.escapeHtml(p.assignedStaffId?.name || '—')}</div>
                      <div class="cell-sub">KH: ${CD.escapeHtml(p.customerUserId?.name || '—')}</div>
                    </td>
                    <td class="nowrap td-actions" data-label="Thao tác">
                      <div class="actions-row">
                        <button type="button" class="btn btn-outline btn-sm" data-view-partner="${p._id}">Chi tiết</button>
                        <button type="button" class="btn btn-outline btn-sm" data-edit-partner="${p._id}">Sửa</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del-partner="${p._id}">Xóa</button>
                      </div>
                    </td>
                  </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>`;

    partnersWrap.querySelectorAll('[data-view-partner]').forEach((btn) => {
      btn.addEventListener('click', () => openPartnerDetail(btn.dataset.viewPartner));
    });
    partnersWrap.querySelectorAll('[data-edit-partner]').forEach((btn) => {
      btn.addEventListener('click', () => openEditPartner(btn.dataset.editPartner));
    });
    partnersWrap.querySelectorAll('[data-del-partner]').forEach((btn) => {
      btn.addEventListener('click', () => handleDeletePartner(btn.dataset.delPartner));
    });
  }

  async function openPartnerDetail(id) {
    const p = partners.find((item) => item._id === id);
    if (!p) return;
    document.getElementById('pd-title').textContent = p.companyName;
    const body = document.getElementById('pd-body');
    body.innerHTML = CD.renderLoading('Đang tải hồ sơ đối tác...');
    CD.openModal('partner-detail-modal');

    try {
      const data = await CD.apiFetch(`/api/contracts?partnerId=${id}&limit=20`);
      const list = data?.items || [];
      const contractsHtml =
        list.length === 0
          ? CD.renderEmpty('Đối tác chưa có hợp đồng nào')
          : `<div class="timeline">
              ${list
                .map(
                  (c) => `
                <a class="timeline-item" href="/contracts/${c._id}" style="display:block;text-decoration:none;color:inherit">
                  <div class="timeline-head">
                    <span class="code-pill">${CD.escapeHtml(c.contractCode)}</span>
                    ${CD.statusBadge(c.status)}
                  </div>
                  <div class="cell-main">${CD.escapeHtml(c.title)}</div>
                  <div class="cell-sub" style="margin-top:4px">${CD.formatVND(c.value)} · ${CD.formatDate(c.startDate)} → ${CD.formatDate(c.endDate)}</div>
                </a>`
                )
                .join('')}
            </div>`;

      body.innerHTML = `
        <div class="info-grid" style="margin-bottom:18px">
          <div><div class="info-item-label">Mã số thuế</div><div class="info-item-value">${CD.escapeHtml(p.taxCode)}</div></div>
          <div><div class="info-item-label">Người liên hệ</div><div class="info-item-value">${CD.escapeHtml(p.contactPerson)}</div></div>
          <div><div class="info-item-label">Điện thoại</div><div class="info-item-value">${CD.escapeHtml(p.phone)}</div></div>
          <div><div class="info-item-label">Email</div><div class="info-item-value">${CD.escapeHtml(p.email)}</div></div>
          <div><div class="info-item-label">Nhân viên phụ trách</div><div class="info-item-value">${CD.escapeHtml(p.assignedStaffId?.name || '—')}</div></div>
          <div><div class="info-item-label">Tổng giá trị giao dịch</div><div class="info-item-value" style="color:var(--primary)">${CD.formatVND(p.totalContractValue || 0)}</div></div>
        </div>
        <div class="info-item-label" style="margin-bottom:10px">Hợp đồng liên quan (${list.length})</div>
        ${contractsHtml}`;
    } catch (err) {
      body.innerHTML = CD.renderError(err.message);
    }
  }

  function getFilteredUsers() {
    const q = (userSearch.value || '').trim().toLowerCase();
    const role = userRoleFilter.value;
    return users.filter((u) => {
      if (role && u.role !== role) return false;
      if (q && !`${u.name} ${u.email}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderUsers() {
    const list = getFilteredUsers();
    document.getElementById('users-count').textContent = `${list.length} tài khoản`;
    if (list.length === 0) {
      usersWrap.innerHTML = CD.renderEmpty('Không tìm thấy tài khoản phù hợp');
      return;
    }

    usersWrap.innerHTML = `
      <div class="table-wrap">
        <table class="responsive-table">
          <thead>
            <tr>
              <th>Người dùng</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th>Ngày tạo</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map(
                (u) => `
              <tr>
                <td data-label="Người dùng">
                  <div class="cell-flex">
                    ${CD.avatarHtml(u.name, true)}
                    <div>
                      <div class="cell-main">${CD.escapeHtml(u.name)}</div>
                      <div class="cell-sub">${CD.escapeHtml(u.email)}</div>
                    </div>
                  </div>
                </td>
                <td class="nowrap" data-label="Vai trò"><span class="badge badge-version">${CD.escapeHtml(CD.roleLabel(u.role))}</span></td>
                <td class="nowrap" data-label="Trạng thái">${
                  u.isActive
                    ? '<span class="badge badge-active"><span class="badge-dot"></span>Hoạt động</span>'
                    : '<span class="badge badge-expired"><span class="badge-dot"></span>Đã khóa</span>'
                }</td>
                <td class="nowrap" data-label="Ngày tạo">${CD.formatDate(u.createdAt)}</td>
                <td class="nowrap td-actions" data-label="Thao tác">
                  ${
                    u._id === window.CDCurrentUser?._id
                      ? '<span class="cell-sub">Tài khoản hiện tại</span>'
                      : `<button type="button" class="btn btn-outline btn-sm" data-toggle-user="${u._id}" data-next-active="${!u.isActive}">${u.isActive ? 'Khóa tài khoản' : 'Mở khóa'}</button>`
                  }
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`;

    usersWrap.querySelectorAll('[data-toggle-user]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextActive = btn.dataset.nextActive === 'true';
        CD.setButtonLoading(btn, true, '...');
        try {
          await CD.apiFetch(`/api/users/${btn.dataset.toggleUser}`, {
            method: 'PATCH',
            body: JSON.stringify({ isActive: nextActive }),
          });
          CD.showToast(nextActive ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.', 'success');
          await loadAll();
        } catch (err) {
          CD.showToast(err.message, 'error');
        } finally {
          CD.setButtonLoading(btn, false);
        }
      });
    });
  }

  function openCreatePartner() {
    partnerForm.reset();
    document.getElementById('partner-id').value = '';
    document.getElementById('partner-modal-title').textContent = 'Thêm đối tác mới';
    populateUserDropdowns();
    CD.openModal('partner-modal');
  }

  function openEditPartner(id) {
    const p = partners.find((item) => item._id === id);
    if (!p) return;
    document.getElementById('partner-id').value = p._id;
    document.getElementById('partner-modal-title').textContent = 'Cập nhật đối tác';
    document.getElementById('p-companyName').value = p.companyName || '';
    document.getElementById('p-taxCode').value = p.taxCode || '';
    document.getElementById('p-contactPerson').value = p.contactPerson || '';
    document.getElementById('p-phone').value = p.phone || '';
    document.getElementById('p-email').value = p.email || '';
    populateUserDropdowns(p.customerUserId?._id || p.customerUserId, p.assignedStaffId?._id || p.assignedStaffId);
    CD.openModal('partner-modal');
  }

  async function handleDeletePartner(id) {
    const p = partners.find((item) => item._id === id);
    if (!window.confirm(`Xóa đối tác "${p?.companyName || ''}"?`)) return;
    try {
      await CD.apiFetch(`/api/partners/${id}`, { method: 'DELETE' });
      CD.showToast('Đã xóa đối tác.', 'success');
      await loadAll();
    } catch (err) {
      CD.showToast(err.message, 'error');
    }
  }

  async function loadAll() {
    partnersWrap.innerHTML = CD.renderSkeleton('table');
    usersWrap.innerHTML = CD.renderSkeleton('table');
    try {
      const [pData, uData] = await Promise.all([
        CD.apiFetch('/api/partners'),
        CD.apiFetch('/api/users'),
      ]);
      partners = pData || [];
      users = uData || [];
      renderKpis();
      renderPartners();
      renderUsers();
    } catch (err) {
      partnersWrap.innerHTML = CD.renderError(err.message);
      usersWrap.innerHTML = CD.renderError(err.message);
    }
  }

  partnerSearch.addEventListener('input', renderPartners);
  partnerStatusFilter.addEventListener('change', renderPartners);
  userSearch.addEventListener('input', renderUsers);
  userRoleFilter.addEventListener('change', renderUsers);

  document.getElementById('btn-add-partner').addEventListener('click', openCreatePartner);
  document.getElementById('btn-add-user').addEventListener('click', () => {
    userForm.reset();
    CD.openModal('user-modal');
  });

  partnerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('partner-id').value;
    const btn = document.getElementById('btn-save-partner');
    const body = {
      companyName: document.getElementById('p-companyName').value.trim(),
      taxCode: document.getElementById('p-taxCode').value.trim(),
      contactPerson: document.getElementById('p-contactPerson').value.trim(),
      phone: document.getElementById('p-phone').value.trim(),
      email: document.getElementById('p-email').value.trim(),
      customerUserId: document.getElementById('p-customerUserId').value,
      assignedStaffId: document.getElementById('p-assignedStaffId').value,
    };

    CD.setButtonLoading(btn, true, 'Đang lưu...');
    try {
      await CD.apiFetch(id ? `/api/partners/${id}` : '/api/partners', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      });
      CD.closeModal('partner-modal');
      CD.showToast(id ? 'Đã cập nhật đối tác.' : 'Đã thêm đối tác mới.', 'success');
      await loadAll();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  });

  userForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-user');
    const body = {
      name: document.getElementById('u-name').value.trim(),
      email: document.getElementById('u-email').value.trim(),
      password: document.getElementById('u-password').value,
      role: document.getElementById('u-role').value,
    };

    CD.setButtonLoading(btn, true, 'Đang tạo...');
    try {
      await CD.apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      CD.closeModal('user-modal');
      CD.showToast('Đã tạo tài khoản thành công.', 'success');
      await loadAll();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  });

  CDInitPage(['ADMIN'], loadAll);
})();
