(function () {
  const root = document.getElementById('dashboard-root');

  const STATUS_COLORS = {
    DRAFT: 'linear-gradient(90deg, #64748b, #475569)',
    PENDING_APPROVAL: 'linear-gradient(90deg, #f59e0b, #d97706)',
    ACTIVE: 'linear-gradient(90deg, #10b981, #059669)',
    EXPIRING_SOON: 'linear-gradient(90deg, #fb923c, #ea580c)',
    EXPIRED: 'linear-gradient(90deg, #f87171, #dc2626)',
    TERMINATED: 'linear-gradient(90deg, #64748b, #334155)',
  };

  const KPI_ICONS = {
    total: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    pending: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    expiring: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    requests: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
  };

  async function loadDashboard() {
    root.innerHTML = `<div class="card">${CD.renderLoading('Đang tải số liệu thống kê...')}</div>`;
    try {
      const data = await CD.apiFetch('/api/dashboard/summary');
      const { kpis, byStatus, expiringSoonList } = data;
      const total = Math.max(1, kpis.totalContracts);

      const barsHtml = Object.keys(STATUS_COLORS)
        .map((status, idx) => {
          const count = byStatus[status] || 0;
          const pct = Math.round((count / total) * 100);
          return `
            <div class="bar-row animate-in" style="--delay:${idx * 55}ms">
              <div class="bar-meta">
                <span>${CD.statusBadge(status)}</span>
                <span><strong>${count}</strong> hợp đồng <span class="cell-sub">(${pct}%)</span></span>
              </div>
              <div class="bar-track">
                <div class="bar-fill" data-target-width="${pct}%" style="width:0%;background:${STATUS_COLORS[status]}"></div>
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
                      <td class="code-cell"><span class="code-pill">${CD.escapeHtml(c.contractCode)}</span></td>
                      <td>
                        <div class="cell-main">${CD.escapeHtml(c.title)}</div>
                        <div class="cell-sub">${CD.escapeHtml(c.partnerId?.companyName || '—')} · ${CD.escapeHtml(c.assignedStaffId?.name || '—')}</div>
                      </td>
                      <td class="nowrap">${CD.formatDate(c.endDate)}</td>
                      <td class="nowrap"><strong>${CD.formatVND(c.value)}</strong></td>
                      <td class="nowrap"><a class="btn btn-outline btn-sm" href="/contracts/${c._id}">Chi tiết</a></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`;

      root.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card kpi-accent-blue animate-in" style="--delay:0ms">
            <div class="kpi-head">
              <div class="kpi-label">Tổng số hợp đồng</div>
              <div class="kpi-icon blue">${KPI_ICONS.total}</div>
            </div>
            <div class="kpi-value">${kpis.totalContracts}</div>
            <div class="kpi-sub">Tổng giá trị: <strong>${CD.formatVND(kpis.totalValue)}</strong></div>
          </div>
          <div class="kpi-card kpi-accent-amber animate-in" style="--delay:60ms">
            <div class="kpi-head">
              <div class="kpi-label">Hợp đồng chờ duyệt</div>
              <div class="kpi-icon amber">${KPI_ICONS.pending}</div>
            </div>
            <div class="kpi-value">${kpis.pendingApprovalContracts}</div>
            <div class="kpi-sub"><a href="/contracts">Xem danh sách trình duyệt →</a></div>
          </div>
          <div class="kpi-card kpi-accent-orange animate-in" style="--delay:120ms">
            <div class="kpi-head">
              <div class="kpi-label">Sắp hết hạn (≤ 30 ngày)</div>
              <div class="kpi-icon orange">${KPI_ICONS.expiring}</div>
            </div>
            <div class="kpi-value">${kpis.expiringSoonContracts}</div>
            <div class="kpi-sub">Đang hiệu lực: <strong>${kpis.activeContracts}</strong> hợp đồng</div>
          </div>
          <div class="kpi-card kpi-accent-green animate-in" style="--delay:180ms">
            <div class="kpi-head">
              <div class="kpi-label">Yêu cầu chờ duyệt</div>
              <div class="kpi-icon green">${KPI_ICONS.requests}</div>
            </div>
            <div class="kpi-value">${kpis.pendingRequests}</div>
            <div class="kpi-sub">${kpis.totalPartners} đối tác · ${kpis.submittedHandovers} bàn giao chờ XN</div>
          </div>
        </div>

        <div class="grid-2 dashboard-grid">
          <div class="card animate-in" style="--delay:220ms">
            <div class="card-header">
              <h2 class="card-title">Phân bổ hợp đồng theo trạng thái</h2>
              <span class="badge badge-version">${kpis.totalContracts} hồ sơ</span>
            </div>
            <div class="card-body">
              <div class="bar-list">${barsHtml}</div>
            </div>
          </div>

          <div class="card animate-in" style="--delay:270ms">
            <div class="card-header">
              <h2 class="card-title">Cảnh báo sắp hết hạn</h2>
              <a class="btn btn-outline btn-sm" href="/contracts">Tất cả HĐ</a>
            </div>
            ${expiringRows}
          </div>
        </div>`;

      // Kích hoạt animation progress bar mượt mà sau khi render DOM
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          root.querySelectorAll('.bar-fill[data-target-width]').forEach((el) => {
            el.style.width = el.dataset.targetWidth;
          });
        });
      });
    } catch (err) {
      root.innerHTML = `<div class="card">${CD.renderError(err.message, 'onclick="window.__reloadDashboard()"')}</div>`;
    }
  }

  window.__reloadDashboard = loadDashboard;
  CDInitPage(['ADMIN'], loadDashboard);
})();
