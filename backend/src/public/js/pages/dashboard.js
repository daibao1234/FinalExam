(function () {
  const root = document.getElementById('dashboard-root');

  const STATUS_COLORS = {
    DRAFT: '#64748b',
    PENDING_APPROVAL: '#d97706',
    ACTIVE: '#059669',
    EXPIRING_SOON: '#ea580c',
    EXPIRED: '#dc2626',
    TERMINATED: '#334155',
  };

  async function loadDashboard() {
    root.innerHTML = `<div class="card">${CD.renderLoading('Đang tải số liệu thống kê...')}</div>`;
    try {
      const data = await CD.apiFetch('/api/dashboard/summary');
      const { kpis, byStatus, expiringSoonList } = data;
      const total = Math.max(1, kpis.totalContracts);

      const barsHtml = Object.keys(STATUS_COLORS)
        .map((status) => {
          const count = byStatus[status] || 0;
          const pct = Math.round((count / total) * 100);
          return `
            <div class="bar-row">
              <div class="bar-meta">
                <span>${CD.statusBadge(status)}</span>
                <span><strong>${count}</strong> hợp đồng (${pct}%)</span>
              </div>
              <div class="bar-track">
                <div class="bar-fill" style="width:${pct}%;background:${STATUS_COLORS[status]}"></div>
              </div>
            </div>`;
        })
        .join('');

      const expiringRows =
        expiringSoonList.length === 0
          ? CD.renderEmpty('Không có hợp đồng nào sắp hết hạn', 'Các hợp đồng còn hiệu lực đều còn trên 30 ngày.')
          : `<div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Mã HĐ</th>
                    <th>Tiêu đề & Đối tác</th>
                    <th>Hết hạn</th>
                    <th>Giá trị</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  ${expiringSoonList
                    .map(
                      (c) => `
                    <tr>
                      <td><strong>${CD.escapeHtml(c.contractCode)}</strong></td>
                      <td>
                        <div class="cell-main">${CD.escapeHtml(c.title)}</div>
                        <div class="cell-sub">${CD.escapeHtml(c.partnerId?.companyName || '—')} · ${CD.escapeHtml(c.assignedStaffId?.name || '—')}</div>
                      </td>
                      <td>${CD.formatDate(c.endDate)}</td>
                      <td>${CD.formatVND(c.value)}</td>
                      <td><a class="btn btn-outline btn-sm" href="/contracts/${c._id}">Chi tiết</a></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`;

      root.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card kpi-accent-blue">
            <div class="kpi-label">Tổng số hợp đồng</div>
            <div class="kpi-value">${kpis.totalContracts}</div>
            <div class="kpi-sub">Tổng giá trị: ${CD.formatVND(kpis.totalValue)}</div>
          </div>
          <div class="kpi-card kpi-accent-amber">
            <div class="kpi-label">Hợp đồng chờ duyệt</div>
            <div class="kpi-value">${kpis.pendingApprovalContracts}</div>
            <div class="kpi-sub"><a href="/contracts">Xem danh sách trình duyệt →</a></div>
          </div>
          <div class="kpi-card kpi-accent-orange">
            <div class="kpi-label">Sắp hết hạn (≤ 30 ngày)</div>
            <div class="kpi-value">${kpis.expiringSoonContracts}</div>
            <div class="kpi-sub">Đang hiệu lực: ${kpis.activeContracts} hợp đồng</div>
          </div>
          <div class="kpi-card kpi-accent-green">
            <div class="kpi-label">Yêu cầu chờ duyệt</div>
            <div class="kpi-value">${kpis.pendingRequests}</div>
            <div class="kpi-sub">${kpis.totalPartners} đối tác · ${kpis.submittedHandovers} mốc bàn giao chờ xác nhận</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">Phân bổ hợp đồng theo trạng thái</h2>
            </div>
            <div class="card-body">
              <div class="bar-list">${barsHtml}</div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">Cảnh báo sắp hết hạn</h2>
              <a class="btn btn-outline btn-sm" href="/contracts">Tất cả HĐ</a>
            </div>
            ${expiringRows}
          </div>
        </div>`;
    } catch (err) {
      root.innerHTML = `<div class="card">${CD.renderError(err.message, 'onclick="window.__reloadDashboard()"')}</div>`;
    }
  }

  window.__reloadDashboard = loadDashboard;
  CDInitPage(['ADMIN'], loadDashboard);
})();
