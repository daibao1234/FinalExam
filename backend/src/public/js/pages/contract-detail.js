(function () {
  const root = document.getElementById('detail-root');
  const contractId = root.dataset.contractId;
  let currentUser = null;
  let contract = null;

  const reqForm = document.getElementById('request-form');
  const reqTypeSelect = document.getElementById('req-type');
  const reqEndDateGroup = document.getElementById('req-enddate-group');
  const reqDraftBanner = document.getElementById('request-draft-banner');
  const handoverForm = document.getElementById('handover-form');
  const rejectForm = document.getElementById('reject-contract-form');

  function reqDraftScope() {
    return `request:${contractId}`;
  }

  function readReqDraft() {
    return {
      requestType: reqTypeSelect.value,
      proposedEndDate: document.getElementById('req-proposedEndDate').value,
      reason: document.getElementById('req-reason').value,
    };
  }

  const saveReqDraftDebounced = CDDraft.createDebouncedSaver(() => {
    if (!currentUser) return;
    const fields = readReqDraft();
    if (CDDraft.hasMeaningfulData({ proposedEndDate: fields.proposedEndDate, reason: fields.reason })) {
      CDDraft.saveDraft(currentUser._id, reqDraftScope(), fields);
    }
  }, 400);

  function syncRenewVisibility() {
    const isRenew = reqTypeSelect.value === 'RENEW';
    reqEndDateGroup.classList.toggle('hidden', !isRenew);
    document.getElementById('req-proposedEndDate').required = isRenew;
  }

  reqTypeSelect.addEventListener('change', () => {
    syncRenewVisibility();
    saveReqDraftDebounced();
  });
  document.getElementById('req-proposedEndDate').addEventListener('input', saveReqDraftDebounced);
  document.getElementById('req-reason').addEventListener('input', saveReqDraftDebounced);

  document.getElementById('btn-clear-request-draft').addEventListener('click', () => {
    CDDraft.clearDraft(currentUser._id, reqDraftScope());
    reqDraftBanner.classList.add('hidden');
    document.getElementById('req-proposedEndDate').value = '';
    document.getElementById('req-reason').value = '';
    CD.showToast('Đã xóa bản nháp tạm của yêu cầu.', 'info');
  });

  function openRequestModal() {
    const options =
      currentUser.role === 'STAFF'
        ? [
            { value: 'RENEW', label: 'Gia hạn hợp đồng (RENEW)' },
            { value: 'AMENDMENT', label: 'Điều chỉnh điều khoản (AMENDMENT)' },
          ]
        : [
            { value: 'RENEW', label: 'Gia hạn hợp đồng (RENEW)' },
            { value: 'AMENDMENT', label: 'Điều chỉnh điều khoản (AMENDMENT)' },
            { value: 'TERMINATE', label: 'Đề nghị thanh lý (TERMINATE)' },
          ];

    reqTypeSelect.innerHTML = options
      .map((opt) => `<option value="${opt.value}">${opt.label}</option>`)
      .join('');

    const saved = CDDraft.loadDraft(currentUser._id, reqDraftScope());
    if (saved && CDDraft.hasMeaningfulData({ proposedEndDate: saved.data?.proposedEndDate, reason: saved.data?.reason })) {
      if (saved.data.requestType && options.some((o) => o.value === saved.data.requestType)) {
        reqTypeSelect.value = saved.data.requestType;
      }
      document.getElementById('req-proposedEndDate').value = saved.data.proposedEndDate || '';
      document.getElementById('req-reason').value = saved.data.reason || '';
      reqDraftBanner.classList.remove('hidden');
    } else {
      document.getElementById('req-proposedEndDate').value = '';
      document.getElementById('req-reason').value = '';
      reqDraftBanner.classList.add('hidden');
    }

    syncRenewVisibility();
    CD.openModal('request-modal');
  }

  function buildActionButtons() {
    const btns = [];
    if (currentUser.role === 'STAFF' && contract.status === 'DRAFT') {
      btns.push(`<button type="button" class="btn btn-primary btn-sm" id="btn-submit-contract">Trình Admin duyệt</button>`);
    }
    if (currentUser.role === 'ADMIN' && contract.status === 'PENDING_APPROVAL') {
      btns.push(`<button type="button" class="btn btn-success btn-sm" id="btn-approve-contract">Phê duyệt (ACTIVE)</button>`);
      btns.push(`<button type="button" class="btn btn-danger btn-sm" id="btn-reject-contract">Từ chối</button>`);
    }
    const canRequest =
      ['STAFF', 'CUSTOMER'].includes(currentUser.role) &&
      ['ACTIVE', 'EXPIRING_SOON', 'EXPIRED'].includes(contract.status);
    if (canRequest) {
      btns.push(`<button type="button" class="btn btn-primary btn-sm" id="btn-open-request">+ Gửi yêu cầu thay đổi</button>`);
    }
    if (['ADMIN', 'STAFF'].includes(currentUser.role)) {
      btns.push(`<button type="button" class="btn btn-outline btn-sm" id="btn-open-handover">+ Cập nhật bàn giao</button>`);
    }
    return btns.join('');
  }

  function buildLifecycleStepper(status) {
    const endStep =
      status === 'TERMINATED'
        ? { key: 'TERMINATED', label: 'Đã thanh lý' }
        : status === 'EXPIRED'
        ? { key: 'EXPIRED', label: 'Đã hết hạn' }
        : { key: 'EXPIRING_SOON', label: 'Sắp hết hạn' };

    const steps = [
      { key: 'DRAFT', label: 'Bản nháp' },
      { key: 'PENDING_APPROVAL', label: 'Chờ duyệt' },
      { key: 'ACTIVE', label: 'Đang hiệu lực' },
      endStep,
    ];

    const currentIndex = Math.max(
      0,
      steps.findIndex((s) => s.key === status)
    );

    return `
      <div class="lifecycle-stepper" aria-label="Vòng đời hợp đồng">
        ${steps
          .map((step, idx) => {
            const cls = idx < currentIndex ? 'done' : idx === currentIndex ? 'current' : '';
            const marker = idx < currentIndex ? '✓' : String(idx + 1);
            return `
              <div class="step-node ${cls}">
                <div class="step-circle">${marker}</div>
                <div class="step-label">${CD.escapeHtml(step.label)}</div>
              </div>`;
          })
          .join('')}
      </div>`;
  }

  function render() {
    const handovers = contract.handovers || [];
    const requests = contract.requests || [];
    const confirmedCount = handovers.filter((h) => h.status === 'CONFIRMED_BY_CUSTOMER').length;

    const handoverHtml =
      handovers.length === 0
        ? CD.renderEmpty('Chưa có mốc bàn giao nào', 'Nhân viên phụ trách sẽ cập nhật tiến độ nghiệm thu tại đây.')
        : `<div class="timeline">
            ${handovers
              .map(
                (h) => `
              <div class="timeline-item">
                <div class="timeline-head">
                  <div class="timeline-title">${CD.escapeHtml(h.milestoneTitle)}</div>
                  ${CD.statusBadge(h.status)}
                </div>
                <p class="pre-wrap" style="font-size:13px">${CD.escapeHtml(h.note || 'Không có ghi chú.')}</p>
                ${
                  h.evidenceUrl
                    ? `<div style="margin-top:6px"><a href="${CD.escapeHtml(h.evidenceUrl)}" target="_blank" rel="noopener noreferrer">Xem minh chứng ↗</a></div>`
                    : ''
                }
                <div class="actions-row" style="margin-top:8px;justify-content:space-between">
                  <span class="cell-sub">Cập nhật: ${CD.escapeHtml(h.updatedBy?.name || '—')} · ${CD.formatDate(h.updatedAt)}</span>
                  ${
                    currentUser.role === 'CUSTOMER' && h.status === 'SUBMITTED'
                      ? `<button type="button" class="btn btn-success btn-sm" data-confirm-handover="${h._id}">Xác nhận đã nhận bàn giao</button>`
                      : ''
                  }
                  ${
                    ['ADMIN', 'STAFF'].includes(currentUser.role) && h.status === 'IN_PROGRESS'
                      ? `<button type="button" class="btn btn-outline btn-sm" data-submit-handover="${h._id}">Gửi khách xác nhận</button>`
                      : ''
                  }
                </div>
              </div>`
              )
              .join('')}
          </div>`;

    const requestsHtml =
      requests.length === 0
        ? CD.renderEmpty('Chưa có yêu cầu thay đổi nào')
        : `<div class="timeline">
            ${requests
              .map(
                (r) => `
              <div class="timeline-item" style="border-left-color:${r.status === 'PENDING' ? 'var(--warning)' : r.status === 'APPROVED' ? 'var(--success)' : 'var(--danger)'}">
                <div class="timeline-head">
                  <span class="badge badge-version">${CD.escapeHtml(CD.requestTypeLabel(r.requestType))}</span>
                  ${CD.statusBadge(r.status)}
                </div>
                <p class="pre-wrap" style="font-size:13px">${CD.escapeHtml(r.reason)}</p>
                ${r.proposedEndDate ? `<div class="cell-sub" style="margin-top:4px;color:var(--primary);font-weight:600">Hạn mới đề xuất: ${CD.formatDate(r.proposedEndDate)}</div>` : ''}
                ${r.reviewNote ? `<div class="cell-sub" style="margin-top:4px">Ghi chú duyệt: ${CD.escapeHtml(r.reviewNote)}</div>` : ''}
                <div class="cell-sub" style="margin-top:6px">Người gửi: ${CD.escapeHtml(r.requestedBy?.name || '—')} (${CD.escapeHtml(r.requesterRole)}) · ${CD.formatDate(r.createdAt)}</div>
              </div>`
              )
              .join('')}
          </div>`;

    root.innerHTML = `
      <div class="card animate-in" style="margin-bottom:20px">
        <div class="card-body">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <span class="code-pill">${CD.escapeHtml(contract.contractCode)}</span>
                ${CD.statusBadge(contract.status)}
                <span class="badge badge-version">Phiên bản v${contract.version || 1}</span>
              </div>
              <h2 style="margin:0;font-size:22px;letter-spacing:-0.02em">${CD.escapeHtml(contract.title)}</h2>
              <div class="cell-sub" style="margin-top:4px">Tạo ngày ${CD.formatDate(contract.createdAt)} · Cập nhật ${CD.formatRelativeTime(contract.updatedAt)} · Nghiệm thu: ${confirmedCount}/${handovers.length} mốc</div>
            </div>
            <div class="actions-row">${buildActionButtons()}</div>
          </div>
          ${buildLifecycleStepper(contract.status)}
          ${
            contract.rejectionReason
              ? `<div class="alert alert-danger" style="margin-top:16px;margin-bottom:0">
                   <div><strong>Admin đã từ chối trước đó:</strong> ${CD.escapeHtml(contract.rejectionReason)}</div>
                 </div>`
              : ''
          }
          ${
            contract.pendingRequest
              ? `<div class="alert alert-warning" style="margin-top:14px;margin-bottom:0">
                   <div>Hợp đồng đang có 1 yêu cầu <strong>${CD.escapeHtml(CD.requestTypeLabel(contract.pendingRequest.requestType))}</strong> chờ Admin xét duyệt (mỗi hợp đồng tối đa 1 yêu cầu PENDING).</div>
                 </div>`
              : ''
          }
        </div>
      </div>

      <div class="detail-layout">
        <div style="display:flex;flex-direction:column;gap:20px">
          <div class="card">
            <div class="card-header"><h3 class="card-title">Thông tin hợp đồng & Điều khoản</h3></div>
            <div class="card-body">
              <div class="info-grid" style="margin-bottom:18px">
                <div>
                  <div class="info-item-label">Giá trị hợp đồng</div>
                  <div class="info-item-value" style="color:var(--primary)">${CD.formatVND(contract.value)}</div>
                </div>
                <div>
                  <div class="info-item-label">Hiệu lực</div>
                  <div class="info-item-value">${CD.formatDate(contract.startDate)} → ${CD.formatDate(contract.endDate)}</div>
                </div>
              </div>
              <div class="info-item-label" style="margin-bottom:6px">Tóm tắt điều khoản & Lịch sử điều chỉnh</div>
              <p class="pre-wrap">${CD.escapeHtml(contract.termsSummary || 'Chưa có tóm tắt điều khoản.')}</p>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Nhật ký bàn giao / Nghiệm thu</h3>
              <span class="cell-sub">${handovers.length} mốc</span>
            </div>
            <div class="card-body">${handoverHtml}</div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:20px">
          <div class="card">
            <div class="card-header"><h3 class="card-title">Đối tác & Phụ trách</h3></div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:14px">
              <div class="cell-flex">
                ${CD.avatarHtml(contract.partnerId?.companyName || 'DT')}
                <div>
                  <div class="cell-main">${CD.escapeHtml(contract.partnerId?.companyName || '—')}</div>
                  <div class="cell-sub">MST: ${CD.escapeHtml(contract.partnerId?.taxCode || '—')}</div>
                  <div class="cell-sub">${CD.escapeHtml(contract.partnerId?.contactPerson || '')} · ${CD.escapeHtml(contract.partnerId?.phone || '')}</div>
                </div>
              </div>
              <div style="border-top:1px solid var(--border);padding-top:12px">
                <div class="info-item-label" style="margin-bottom:6px">Nhân viên phụ trách</div>
                <div class="cell-flex">
                  ${CD.avatarHtml(contract.assignedStaffId?.name || 'ST', true)}
                  <div>
                    <div class="cell-main">${CD.escapeHtml(contract.assignedStaffId?.name || '—')}</div>
                    <div class="cell-sub">${CD.escapeHtml(contract.assignedStaffId?.email || '')}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Lịch sử yêu cầu thay đổi</h3>
              <span class="cell-sub">${requests.length} yêu cầu</span>
            </div>
            <div class="card-body">${requestsHtml}</div>
          </div>
        </div>
      </div>`;

    document.getElementById('btn-submit-contract')?.addEventListener('click', handleSubmitContract);
    document.getElementById('btn-approve-contract')?.addEventListener('click', handleApproveContract);
    document.getElementById('btn-reject-contract')?.addEventListener('click', () => {
      rejectForm.reset();
      CD.openModal('reject-contract-modal');
    });
    document.getElementById('btn-open-request')?.addEventListener('click', openRequestModal);
    document.getElementById('btn-open-handover')?.addEventListener('click', () => {
      handoverForm.reset();
      CD.openModal('handover-modal');
    });

    root.querySelectorAll('[data-confirm-handover]').forEach((btn) => {
      btn.addEventListener('click', () => handleConfirmHandover(btn, btn.dataset.confirmHandover));
    });
    root.querySelectorAll('[data-submit-handover]').forEach((btn) => {
      btn.addEventListener('click', () => handleSubmitHandover(btn, btn.dataset.submitHandover));
    });
  }

  async function handleSubmitContract(e) {
    if (!window.confirm('Trình hợp đồng này lên Admin phê duyệt?')) return;
    CD.setButtonLoading(e.target, true, 'Đang trình...');
    try {
      await CD.apiFetch(`/api/contracts/${contractId}/submit`, { method: 'POST' });
      CD.showToast('Đã trình hợp đồng lên Admin phê duyệt.', 'success');
      await loadDetail();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(e.target, false);
    }
  }

  async function handleApproveContract(e) {
    if (!window.confirm('Phê duyệt hợp đồng này sang trạng thái hiệu lực?')) return;
    CD.setButtonLoading(e.target, true, 'Đang duyệt...');
    try {
      await CD.apiFetch(`/api/contracts/${contractId}/approve`, { method: 'POST' });
      CD.showToast('Đã phê duyệt hợp đồng!', 'success');
      await loadDetail();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(e.target, false);
    }
  }

  async function handleConfirmHandover(btn, id) {
    CD.setButtonLoading(btn, true, 'Đang xác nhận...');
    try {
      await CD.apiFetch(`/api/handovers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CONFIRMED_BY_CUSTOMER' }),
      });
      CD.showToast('Đã xác nhận nhận bàn giao!', 'success');
      await loadDetail();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  }

  async function handleSubmitHandover(btn, id) {
    CD.setButtonLoading(btn, true, '...');
    try {
      await CD.apiFetch(`/api/handovers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'SUBMITTED' }),
      });
      CD.showToast('Đã gửi mốc bàn giao chờ khách hàng xác nhận.', 'success');
      await loadDetail();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  }

  async function loadDetail() {
    root.innerHTML = `<div class="card">${CD.renderLoading('Đang tải chi tiết hợp đồng...')}</div>`;
    try {
      contract = await CD.apiFetch(`/api/contracts/${contractId}`);
      render();
    } catch (err) {
      root.innerHTML = `<div class="card">${CD.renderError(err.message)}</div>`;
    }
  }

  rejectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-confirm-reject-contract');
    CD.setButtonLoading(btn, true, 'Đang xử lý...');
    try {
      await CD.apiFetch(`/api/contracts/${contractId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reviewNote: document.getElementById('rc-note').value.trim() }),
      });
      CD.closeModal('reject-contract-modal');
      CD.showToast('Đã từ chối và trả hợp đồng về bản nháp (DRAFT).', 'info');
      await loadDetail();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  });

  reqForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-request');
    const body = {
      contractId,
      requestType: reqTypeSelect.value,
      reason: document.getElementById('req-reason').value.trim(),
    };
    if (body.requestType === 'RENEW') {
      body.proposedEndDate = document.getElementById('req-proposedEndDate').value;
    }

    CD.setButtonLoading(btn, true, 'Đang gửi...');
    try {
      await CD.apiFetch('/api/requests', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      CDDraft.clearDraft(currentUser._id, reqDraftScope());
      reqDraftBanner.classList.add('hidden');
      CD.closeModal('request-modal');
      CD.showToast('Đã gửi yêu cầu thành công!', 'success');
      await loadDetail();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  });

  handoverForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-handover');
    const body = {
      milestoneTitle: document.getElementById('h-title').value.trim(),
      status: document.getElementById('h-status').value,
      evidenceUrl: document.getElementById('h-evidenceUrl').value.trim(),
      note: document.getElementById('h-note').value.trim(),
    };

    CD.setButtonLoading(btn, true, 'Đang lưu...');
    try {
      await CD.apiFetch(`/api/contracts/${contractId}/handovers`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      CD.closeModal('handover-modal');
      CD.showToast('Đã thêm mốc bàn giao mới.', 'success');
      await loadDetail();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  });

  CDInitPage(['ADMIN', 'STAFF', 'CUSTOMER'], async (user) => {
    currentUser = user;
    await loadDetail();
  });
})();
