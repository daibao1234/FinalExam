(function () {
  let partners = [];
  let users = [];

  const partnersWrap = document.getElementById('partners-table-wrap');
  const usersWrap = document.getElementById('users-table-wrap');
  const partnerForm = document.getElementById('partner-form');
  const userForm = document.getElementById('user-form');

  // Tab switch
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      document.getElementById('tab-partners').classList.toggle('hidden', tab !== 'partners');
      document.getElementById('tab-users').classList.toggle('hidden', tab !== 'users');
    });
  });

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

  function renderPartners() {
    document.getElementById('partners-count').textContent = `${partners.length} đối tác`;
    if (partners.length === 0) {
      partnersWrap.innerHTML = CD.renderEmpty('Chưa có đối tác nào', 'Nhấn "+ Thêm đối tác" để tạo mới.');
      return;
    }

    partnersWrap.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Công ty đối tác</th>
              <th>MST</th>
              <th>Liên hệ</th>
              <th>Khách hàng (CUSTOMER)</th>
              <th>Phụ trách (STAFF)</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${partners
              .map(
                (p) => `
              <tr>
                <td>
                  <div class="cell-flex">
                    ${CD.avatarHtml(p.companyName, true)}
                    <div>
                      <div class="cell-main">${CD.escapeHtml(p.companyName)}</div>
                      <div class="cell-sub">${CD.escapeHtml(p.email)}</div>
                    </div>
                  </div>
                </td>
                <td>${CD.escapeHtml(p.taxCode)}</td>
                <td>
                  <div>${CD.escapeHtml(p.contactPerson)}</div>
                  <div class="cell-sub">${CD.escapeHtml(p.phone)}</div>
                </td>
                <td>
                  <div class="cell-main">${CD.escapeHtml(p.customerUserId?.name || '—')}</div>
                  <div class="cell-sub">${CD.escapeHtml(p.customerUserId?.email || '')}</div>
                </td>
                <td>
                  <div class="cell-main">${CD.escapeHtml(p.assignedStaffId?.name || '—')}</div>
                  <div class="cell-sub">${CD.escapeHtml(p.assignedStaffId?.email || '')}</div>
                </td>
                <td>
                  <div class="actions-row">
                    <button type="button" class="btn btn-outline btn-sm" data-edit-partner="${p._id}">Sửa</button>
                    <button type="button" class="btn btn-danger btn-sm" data-del-partner="${p._id}">Xóa</button>
                  </div>
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`;

    partnersWrap.querySelectorAll('[data-edit-partner]').forEach((btn) => {
      btn.addEventListener('click', () => openEditPartner(btn.dataset.editPartner));
    });
    partnersWrap.querySelectorAll('[data-del-partner]').forEach((btn) => {
      btn.addEventListener('click', () => handleDeletePartner(btn.dataset.delPartner));
    });
  }

  function renderUsers() {
    document.getElementById('users-count').textContent = `${users.length} tài khoản`;
    if (users.length === 0) {
      usersWrap.innerHTML = CD.renderEmpty('Chưa có tài khoản nào');
      return;
    }

    usersWrap.innerHTML = `
      <div class="table-wrap">
        <table>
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
            ${users
              .map(
                (u) => `
              <tr>
                <td>
                  <div class="cell-flex">
                    ${CD.avatarHtml(u.name, true)}
                    <div>
                      <div class="cell-main">${CD.escapeHtml(u.name)}</div>
                      <div class="cell-sub">${CD.escapeHtml(u.email)}</div>
                    </div>
                  </div>
                </td>
                <td><span class="badge badge-version">${CD.escapeHtml(u.role)}</span></td>
                <td>${
                  u.isActive
                    ? '<span class="badge badge-active">Hoạt động</span>'
                    : '<span class="badge badge-expired">Đã khóa</span>'
                }</td>
                <td>${CD.formatDate(u.createdAt)}</td>
                <td>
                  ${
                    u._id === window.CDCurrentUser?._id
                      ? '<span class="cell-sub">Tài khoản hiện tại</span>'
                      : `<button type="button" class="btn btn-outline btn-sm" data-toggle-user="${u._id}" data-next-active="${!u.isActive}">${u.isActive ? 'Khóa' : 'Mở khóa'}</button>`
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
    partnersWrap.innerHTML = CD.renderLoading('Đang tải đối tác...');
    usersWrap.innerHTML = CD.renderLoading('Đang tải tài khoản...');
    try {
      const [pData, uData] = await Promise.all([
        CD.apiFetch('/api/partners'),
        CD.apiFetch('/api/users'),
      ]);
      partners = pData || [];
      users = uData || [];
      renderPartners();
      renderUsers();
    } catch (err) {
      partnersWrap.innerHTML = CD.renderError(err.message);
      usersWrap.innerHTML = CD.renderError(err.message);
    }
  }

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
