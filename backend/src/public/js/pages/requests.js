(function () {
  let requests = [];
  const wrap = document.getElementById('requests-table-wrap');
  const statusFilter = document.getElementById('filter-req-status');
  const typeFilter = document.getElementById('filter-req-type');
  const reviewForm = document.getElementById('review-form');

  function render() {
    document.getElementById('requests-count').textContent = `${requests.length} yêu cầu`;
    if (requests.length === 0) {
      wrap.innerHTML = CD.renderEmpty('Không có yêu cầu nào', 'Thay đổi bộ lọc để xem các yêu cầu khác.');
      return;
    }

    wrap.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Hợp đồng</th>
              <th>Loại yêu cầu</th>
              <th>Người gửi</th>
              <th>Nội dung / Hạn đề xuất</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${requests
              .map(
                (r) => `
              <tr>
                <td>
                  <a href="/contracts/${r.contractId?._id}" class="cell-main">${CD.escapeHtml(r.contractId?.contractCode || '—')}</a>
                  <div class="cell-sub">${CD.escapeHtml(r.contractId?.partnerId?.companyName || '')}</div>
                  <div class="cell-sub">v${r.contractId?.version || 1} · ${CD.statusBadge(r.contractId?.status || '')}</div>
                </td>
                <td><span class="badge badge-version">${CD.escapeHtml(CD.requestTypeLabel(r.requestType))}</span></td>
                <td>
                  <div class="cell-main">${CD.escapeHtml(r.requestedBy?.name || '—')}</div>
                  <div class="cell-sub">${CD.escapeHtml(r.requesterRole)} · ${CD.formatDate(r.createdAt)}</div>
                </td>
                <td style="max-width:300px">
                  <div>${CD.escapeHtml(r.reason)}</div>
                  ${r.proposedEndDate ? `<div class="cell-sub" style="margin-top:4px;color:var(--primary);font-weight:600">Hạn mới đề xuất: ${CD.formatDate(r.proposedEndDate)}</div>` : ''}
                  ${r.reviewNote ? `<div class="cell-sub" style="margin-top:4px">Phản hồi Admin: ${CD.escapeHtml(r.reviewNote)}</div>` : ''}
                </td>
                <td>${CD.statusBadge(r.status)}</td>
                <td>
                  ${
                    r.status === 'PENDING'
                      ? `<div class="actions-row">
                          <button type="button" class="btn btn-success btn-sm" data-review-id="${r._id}" data-decision="APPROVED">Duyệt</button>
                          <button type="button" class="btn btn-danger btn-sm" data-review-id="${r._id}" data-decision="REJECTED">Từ chối</button>
                        </div>`
                      : `<span class="cell-sub">${CD.escapeHtml(r.reviewedBy?.name || '—')}<br>${CD.formatDate(r.reviewedAt)}</span>`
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
    wrap.innerHTML = CD.renderLoading('Đang tải yêu cầu...');
    const params = new URLSearchParams();
    if (statusFilter.value) params.set('status', statusFilter.value);
    if (typeFilter.value) params.set('requestType', typeFilter.value);

    try {
      const data = await CD.apiFetch(`/api/requests?${params.toString()}`);
      requests = data?.items || [];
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

  statusFilter.addEventListener('change', loadRequests);
  typeFilter.addEventListener('change', loadRequests);
  document.getElementById('btn-refresh-requests').addEventListener('click', loadRequests);
  window.__reloadRequests = loadRequests;

  CDInitPage(['ADMIN'], loadRequests);
})();
