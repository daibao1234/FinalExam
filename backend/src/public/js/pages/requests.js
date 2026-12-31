(function () {
  let requests = [];
  const kpiRoot = document.getElementById('req-kpis');
  const wrap = document.getElementById('requests-table-wrap');
  const qInput = document.getElementById('filter-req-q');
  const statusFilter = document.getElementById('filter-req-status');
  const typeFilter = document.getElementById('filter-req-type');
  const reviewForm = document.getElementById('review-form');

  function renderKpis(stats) {
    kpiRoot.innerHTML = `
      <div class="kpi-card kpi-accent-blue animate-in" style="--delay:0ms">
        <div class="kpi-label">Tổng yêu cầu</div>
        <div class="kpi-value" data-countup="${stats.total || 0}">0</div>
        <div class="kpi-sub">Toàn bộ lịch sử hệ thống</div>
      </div>
      <div class="kpi-card kpi-accent-amber animate-in" style="--delay:50ms">
        <div class="kpi-label">Đang chờ duyệt</div>
        <div class="kpi-value" data-countup="${stats.PENDING || 0}">0</div>
        <div class="kpi-sub">Cần quản trị viên xử lý</div>
      </div>
      <div class="kpi-card kpi-accent-green animate-in" style="--delay:100ms">
        <div class="kpi-label">Đã phê duyệt</div>
        <div class="kpi-value" data-countup="${stats.APPROVED || 0}">0</div>
        <div class="kpi-sub">Đã cập nhật phiên bản HĐ</div>
      </div>
      <div class="kpi-card kpi-accent-rose animate-in" style="--delay:150ms">
        <div class="kpi-label">Đã từ chối</div>
        <div class="kpi-value" data-countup="${stats.REJECTED || 0}">0</div>
        <div class="kpi-sub">Đã phản hồi kèm lý do</div>
      </div>`;

    kpiRoot.querySelectorAll('[data-countup]').forEach((el) => {
      CD.animateCountUp(el, Number(el.dataset.countup), (v) => String(Math.round(v)));
    });
  }

  function getFiltered() {
    const q = (qInput.value || '').trim().toLowerCase();
    if (!q) return requests;
    return requests.filter((r) => {
      const hay = `${r.contractId?.contractCode || ''} ${r.contractId?.partnerId?.companyName || ''} ${r.requestedBy?.name || ''} ${r.reason || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function render() {
    const list = getFiltered();
    document.getElementById('requests-count').textContent = `${list.length} yêu cầu`;
    if (list.length === 0) {
      wrap.innerHTML = CD.renderEmpty('Không có yêu cầu nào', 'Thay đổi bộ lọc để xem các yêu cầu khác.');
      return;
    }

    wrap.innerHTML = `
      <div class="table-wrap">
        <table class="responsive-table">
          <thead>
            <tr>
              <th>Hợp đồng</th>
              <th>Loại</th>
              <th>Người gửi</th>
              <th>Nội dung & Thời gian</th>
              <th>Người xử lý</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map(
                (r) => `
              <tr>
                <td class="nowrap" data-label="Hợp đồng">
                  <a href="/contracts/${r.contractId?._id}" class="code-pill">${CD.escapeHtml(r.contractId?.contractCode || '—')}</a>
                  <div class="cell-sub" style="margin-top:4px">${CD.escapeHtml(r.contractId?.partnerId?.companyName || '')} · v${r.contractId?.version || 1}</div>
                </td>
                <td class="nowrap" data-label="Loại"><span class="badge badge-version">${CD.escapeHtml(CD.requestTypeLabel(r.requestType))}</span></td>
                <td class="nowrap" data-label="Người gửi">
                  <div class="cell-flex">
                    ${CD.avatarHtml(r.requestedBy?.name || 'U', true)}
                    <div>
                      <div class="cell-main">${CD.escapeHtml(r.requestedBy?.name || '—')}</div>
                      <div class="cell-sub">${CD.escapeHtml(CD.roleLabel(r.requesterRole))}</div>
                    </div>
                  </div>
                </td>
                <td style="min-width:240px;max-width:340px" data-label="Nội dung">
                  <div>${CD.escapeHtml(r.reason)}</div>
                  ${r.proposedEndDate ? `<div class="cell-sub" style="margin-top:4px;color:var(--primary);font-weight:600">Hạn mới đề xuất: ${CD.formatDate(r.proposedEndDate)}</div>` : ''}
                  ${r.reviewNote ? `<div class="cell-sub" style="margin-top:4px">Phản hồi Admin: ${CD.escapeHtml(r.reviewNote)}</div>` : ''}
                  <div class="cell-sub" style="margin-top:4px">Gửi lúc: ${CD.formatDateTime(r.createdAt)}</div>
                </td>
                <td class="nowrap" data-label="Người xử lý">
                  ${
                    r.reviewedBy
                      ? `<div class="cell-main">${CD.escapeHtml(r.reviewedBy.name)}</div><div class="cell-sub">${CD.formatDateTime(r.reviewedAt)}</div>`
                      : '<span class="cell-sub">Chưa xử lý</span>'
                  }
                </td>
                <td class="nowrap" data-label="Trạng thái">${CD.statusBadge(r.status)}</td>
                <td class="nowrap td-actions" data-label="Thao tác">
                  ${
                    r.status === 'PENDING'
                      ? `<div class="actions-row">
                          <button type="button" class="btn btn-success btn-sm" data-review-id="${r._id}" data-decision="APPROVED">Duyệt</button>
                          <button type="button" class="btn btn-danger btn-sm" data-review-id="${r._id}" data-decision="REJECTED">Từ chối</button>
                        </div>`
                      : `<a class="btn btn-outline btn-sm" href="/contracts/${r.contractId?._id}">Xem HĐ</a>`
                  }
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>`;

    wrap.querySelectorAll('[data-review-id]').forEach((btn) => {
      btn.addEventListener('click', () => openReviewModal(btn.dataset.reviewId, btn.dataset.decision));
    });
  }

  function openReviewModal(id, decision) {
    const reqItem = requests.find((x) => x._id === id);
    if (!reqItem) return;

    document.getElementById('review-request-id').value = id;
    document.getElementById('review-decision').value = decision;
    document.getElementById('review-note').value = '';

    const isApprove = decision === 'APPROVED';
    document.getElementById('review-modal-title').textContent = isApprove
      ? 'Phê duyệt yêu cầu'
      : 'Từ chối yêu cầu';
    document.getElementById('review-note-req').classList.toggle('hidden', isApprove);
    document.getElementById('review-note').required = !isApprove;

    const btn = document.getElementById('btn-submit-review');
    btn.className = `btn ${isApprove ? 'btn-success' : 'btn-danger'}`;
    btn.textContent = isApprove ? 'Xác nhận Duyệt' : 'Xác nhận Từ chối';

    document.getElementById('review-summary').innerHTML = `
      <div><strong>${CD.escapeHtml(reqItem.contractId?.contractCode || '')}</strong> · ${CD.escapeHtml(CD.requestTypeLabel(reqItem.requestType))}</div>
      <div>${CD.escapeHtml(reqItem.reason)}</div>`;

    CD.openModal('review-modal');
  }

  async function loadRequests() {
    wrap.innerHTML = CD.renderSkeleton('table');
    const params = new URLSearchParams();
    if (statusFilter.value) params.set('status', statusFilter.value);
    if (typeFilter.value) params.set('requestType', typeFilter.value);

    try {
      const [data, summary] = await Promise.all([
        CD.apiFetch(`/api/requests?${params.toString()}`),
        CD.apiFetch('/api/dashboard/summary'),
      ]);
      requests = data?.items || [];
      renderKpis(summary?.requestStats || { PENDING: 0, APPROVED: 0, REJECTED: 0, total: 0 });
      render();
    } catch (err) {
      wrap.innerHTML = CD.renderError(err.message, 'onclick="window.__reloadRequests()"');
    }
  }

  reviewForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('review-request-id').value;
    const decision = document.getElementById('review-decision').value;
    const reviewNote = document.getElementById('review-note').value.trim();

    if (decision === 'REJECTED' && !reviewNote) {
      CD.showToast('Vui lòng nhập lý do từ chối.', 'error');
      return;
    }

    const btn = document.getElementById('btn-submit-review');
    CD.setButtonLoading(btn, true, 'Đang xử lý...');
    try {
      await CD.apiFetch(`/api/requests/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, reviewNote }),
      });
      CD.closeModal('review-modal');
      CD.showToast(
        decision === 'APPROVED'
          ? 'Đã duyệt yêu cầu và cập nhật phiên bản hợp đồng!'
          : 'Đã từ chối yêu cầu.',
        'success'
      );
      await loadRequests();
    } catch (err) {
      CD.showToast(err.message, 'error');
    } finally {
      CD.setButtonLoading(btn, false);
    }
  });

  qInput.addEventListener('input', render);
  statusFilter.addEventListener('change', loadRequests);
  typeFilter.addEventListener('change', loadRequests);
  document.getElementById('btn-refresh-requests').addEventListener('click', loadRequests);
  window.__reloadRequests = loadRequests;

  CDInitPage(['ADMIN'], loadRequests);
})();
