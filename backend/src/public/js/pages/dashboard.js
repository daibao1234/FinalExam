(function () {
  const root = document.getElementById('dashboard-root');

  const STATUS_COLORS = {
    ACTIVE: '#059669',
    EXPIRING_SOON: '#ea580c',
    PENDING_APPROVAL: '#d97706',
    DRAFT: '#64748b',
    EXPIRED: '#e11d48',
    TERMINATED: '#334155',
  };

  const KPI_ICONS = {
    total: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    value: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
    active: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    pending: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    expiring: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    requests: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`,
  };

  function buildDonutSvg(byStatus, total) {
    const r = 64;
    const c = 2 * Math.PI * r;
    if (total === 0) {
      return `
        <svg viewBox="0 0 170 170" width="170" height="170">
          <circle cx="85" cy="85" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="18"/>
        </svg>`;
    }

    let offset = 0;
    const segments = Object.keys(STATUS_COLORS)
      .map((status) => {
        const count = byStatus[status] || 0;
        if (count === 0) return '';
        const segLen = (count / total) * c;
        const dash = `${Math.max(2, segLen - 2)} ${c}`;
        const seg = `<circle cx="85" cy="85" r="${r}" fill="none" stroke="${STATUS_COLORS[status]}" stroke-width="18" stroke-dasharray="${dash}" stroke-dashoffset="${-offset}" stroke-linecap="butt" transform="rotate(-90 85 85)"/>`;
        offset += segLen;
        return seg;
      })
      .join('');

    return `
      <svg viewBox="0 0 170 170" width="170" height="170">
        <circle cx="85" cy="85" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="18"/>
        ${segments}
      </svg>`;
  }

  function buildMonthlyChart(monthlyStats) {
    if (!Array.isArray(monthlyStats) || monthlyStats.length === 0) {
      return CD.renderEmpty('Chưa có dữ liệu theo tháng');
    }
    const maxCount = Math.max(1, ...monthlyStats.map((m) => m.count));

    return `
      <div class="monthly-chart">
        ${monthlyStats
          .map((m) => {
            const pct = m.count > 0 ? Math.max(12, Math.round((m.count / maxCount) * 100)) : 4;
            return `
              <div class="month-col" title="${CD.escapeHtml(m.label)}: ${m.count} hợp đồng · ${CD.formatVND(m.totalValue)}">
                <div class="month-val">${m.count}</div>
                <div class="month-bar-track">
                  <div class="month-bar-fill" data-target-height="${pct}%" style="height:0%"></div>
                </div>
                <div class="month-label">${CD.escapeHtml(m.label)}</div>
              </div>`;
          })
          .join('')}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;font-size:12px;color:var(--text-muted)">
        <span>Số hợp đồng mới khởi tạo trong 6 tháng gần nhất</span>
        <span>Nguồn: MongoDB Atlas</span>
      </div>`;
  }

  function buildActivityIcon(type) {
    if (type === 'REQUEST') {
      return `<div class="activity-icon request"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg></div>`;
    }
    if (type === 'HANDOVER') {
      return `<div class="activity-icon handover"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></div>`;
    }
    return `<div class="activity-icon contract"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div>`;
  }

  async function loadDashboard(user) {
    root.innerHTML = CD.renderSkeleton('dashboard');
    try {
      const data = await CD.apiFetch('/api/dashboard/summary');
      const {
        kpis,
        byStatus,
        valueByStatus = {},
        requestStats = { PENDING: 0, APPROVED: 0, REJECTED: 0, total: 0 },
        handoverStats = { IN_PROGRESS: 0, SUBMITTED: 0, CONFIRMED_BY_CUSTOMER: 0, total: 0 },
        monthlyStats = [],
        expiringSoonList = [],
        recentActivities = [],
        alerts = [],
      } = data;

      const total = kpis.totalContracts || 0;
      const reqDone = (requestStats.APPROVED || 0) + (requestStats.REJECTED || 0);
      const reqPct = requestStats.total > 0 ? Math.round((reqDone / requestStats.total) * 100) : 0;
      const handoverPct =
        handoverStats.total > 0
          ? Math.round(((handoverStats.CONFIRMED_BY_CUSTOMER || 0) / handoverStats.total) * 100)
          : 0;

      const legendHtml = Object.keys(STATUS_COLORS)
        .map((status) => {
          const count = byStatus[status] || 0;
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return `
            <div class="legend-item">
              <div class="legend-left">
                <span class="legend-swatch" style="background:${STATUS_COLORS[status]}"></span>
                <span>${CD.escapeHtml(CD.STATUS_LABELS[status] || status)}</span>
              </div>
              <div class="nowrap">
                <strong>${count}</strong>
                <span class="cell-sub">(${pct}%) · ${CD.formatCompactVND(valueByStatus[status] || 0)}</span>
              </div>
            </div>`;
        })
        .join('');

      const activitiesHtml =
        recentActivities.length === 0
          ? CD.renderEmpty('Chưa có hoạt động gần đây', 'Các thao tác hợp đồng, yêu cầu và bàn giao sẽ hiển thị tại đây.')
          : `<div class="activity-list">
              ${recentActivities
                .map(
                  (a) => `
                <a class="activity-item" href="${CD.escapeHtml(a.link || '#')}">
                  ${buildActivityIcon(a.type)}
                  <div style="min-width:0;flex:1">
                    <div class="cell-main" style="font-size:13px">${CD.escapeHtml(a.title)}</div>
                    <div class="cell-sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${CD.escapeHtml(a.subtitle || '')}</div>
                    <div class="cell-sub" style="margin-top:3px">${CD.escapeHtml(a.actor)} · ${CD.formatRelativeTime(a.timestamp)}</div>
                  </div>
                  <div>${CD.statusBadge(a.status)}</div>
                </a>`
                )
                .join('')}
            </div>`;

      const alertsHtml =
        alerts.length === 0
          ? CD.renderEmpty('Không có cảnh báo nào', 'Mọi hợp đồng và yêu cầu đều đang ở trạng thái ổn định.')
          : `<div class="alert-list">
              ${alerts
                .map(
                  (al) => `
                <a class="alert-feed-item" href="${CD.escapeHtml(al.link || '#')}">
                  <span class="alert-pill ${CD.escapeHtml(al.severity || 'info')}"></span>
                  <div style="min-width:0;flex:1">
                    <div class="cell-main" style="font-size:13px">${CD.escapeHtml(al.title)}</div>
                    <div class="cell-sub">${CD.escapeHtml(al.subtitle || '')}</div>
                  </div>
                  <span class="cell-sub nowrap">Xem →</span>
                </a>`
                )
                .join('')}
            </div>`;

      const expiringTableHtml =
        expiringSoonList.length === 0
          ? CD.renderEmpty('Không có hợp đồng sắp hết hạn', 'Tất cả hợp đồng đang hiệu lực đều còn trên 30 ngày.')
          : `<div class="table-wrap">
              <table class="responsive-table">
                <thead>
                  <tr>
                    <th>Mã HĐ</th>
                    <th>Tên hợp đồng & Đối tác</th>
                    <th>Hết hạn</th>
                    <th>Giá trị</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${expiringSoonList
                    .map(
                      (c) => `
                    <tr>
                      <td class="code-cell" data-label="Mã HĐ"><span class="code-pill">${CD.escapeHtml(c.contractCode)}</span></td>
                      <td data-label="Hợp đồng">
                        <div class="cell-main">${CD.escapeHtml(c.title)}</div>
                        <div class="cell-sub">${CD.escapeHtml(c.partnerId?.companyName || '—')} · ${CD.escapeHtml(c.assignedStaffId?.name || '—')}</div>
                      </td>
                      <td class="nowrap" data-label="Hết hạn">${CD.formatDate(c.endDate)}</td>
                      <td class="nowrap" data-label="Giá trị"><strong>${CD.formatVND(c.value)}</strong></td>
                      <td class="nowrap td-actions" data-label="Thao tác"><a class="btn btn-outline btn-sm" href="/contracts/${c._id}">Chi tiết</a></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`;

      root.innerHTML = `
        <section class="exec-banner animate-in" style="--delay:0ms">
          <div>
            <h2>Xin chào, ${CD.escapeHtml(user?.name || 'Quản trị viên')}</h2>
            <p>Tổng quan dữ liệu thực tế từ hệ thống · ${kpis.totalContracts} hợp đồng · ${kpis.totalPartners} đối tác doanh nghiệp đang quản lý.</p>
          </div>
          <div class="exec-actions">
            <a class="btn btn-banner-light btn-sm" href="/requests">Phê duyệt yêu cầu (${kpis.pendingRequests})</a>
            <a class="btn btn-banner-white btn-sm" href="/contracts">+ Quản lý hợp đồng</a>
          </div>
        </section>

        <section class="kpi-grid kpi-grid-6">
          <div class="kpi-card kpi-accent-blue animate-in" style="--delay:40ms">
            <div class="kpi-head">
              <div class="kpi-label">Tổng số hợp đồng</div>
              <div class="kpi-icon blue">${KPI_ICONS.total}</div>
            </div>
            <div class="kpi-value" data-countup="${kpis.totalContracts}">0</div>
            <div class="kpi-sub">${kpis.totalPartners} đối tác · ${kpis.draftContracts || 0} bản nháp</div>
          </div>

          <div class="kpi-card kpi-accent-indigo animate-in" style="--delay:80ms">
            <div class="kpi-head">
              <div class="kpi-label">Tổng giá trị hợp đồng</div>
              <div class="kpi-icon indigo">${KPI_ICONS.value}</div>
            </div>
            <div class="kpi-value compact" data-countup-vnd="${kpis.totalValue}">0 ₫</div>
            <div class="kpi-sub">Tính trên toàn bộ hồ sơ hiện có</div>
          </div>

          <div class="kpi-card kpi-accent-green animate-in" style="--delay:120ms">
            <div class="kpi-head">
              <div class="kpi-label">Đang hiệu lực</div>
              <div class="kpi-icon green">${KPI_ICONS.active}</div>
            </div>
            <div class="kpi-value" data-countup="${kpis.activeContracts}">0</div>
            <div class="kpi-sub">Giá trị: ${CD.formatCompactVND(valueByStatus.ACTIVE || 0)}</div>
          </div>

          <div class="kpi-card kpi-accent-amber animate-in" style="--delay:160ms">
            <div class="kpi-head">
              <div class="kpi-label">Chờ phê duyệt</div>
              <div class="kpi-icon amber">${KPI_ICONS.pending}</div>
            </div>
            <div class="kpi-value" data-countup="${kpis.pendingApprovalContracts}">0</div>
            <div class="kpi-sub"><a href="/contracts">Xem hồ sơ trình duyệt →</a></div>
          </div>

          <div class="kpi-card kpi-accent-orange animate-in" style="--delay:200ms">
            <div class="kpi-head">
              <div class="kpi-label">Sắp hết hạn (≤ 30 ngày)</div>
              <div class="kpi-icon orange">${KPI_ICONS.expiring}</div>
            </div>
            <div class="kpi-value" data-countup="${kpis.expiringSoonContracts}">0</div>
            <div class="kpi-sub">Đã hết hạn: ${kpis.expiredContracts || 0} hợp đồng</div>
          </div>

          <div class="kpi-card kpi-accent-rose animate-in" style="--delay:240ms">
            <div class="kpi-head">
              <div class="kpi-label">Yêu cầu chờ xử lý</div>
              <div class="kpi-icon rose">${KPI_ICONS.requests}</div>
            </div>
            <div class="kpi-value" data-countup="${kpis.pendingRequests}">0</div>
            <div class="kpi-sub">${kpis.submittedHandovers} mốc bàn giao chờ khách XN</div>
          </div>
        </section>

        <section class="grid-2">
          <div class="card animate-in" style="--delay:260ms">
            <div class="card-header">
              <h3 class="card-title">Phân bố hợp đồng theo trạng thái</h3>
              <span class="badge badge-version">${total} hồ sơ</span>
            </div>
            <div class="card-body">
              <div class="donut-layout">
                <div class="donut-wrap">
                  ${buildDonutSvg(byStatus, total)}
                  <div class="donut-center">
                    <div class="donut-total">${total}</div>
                    <div class="donut-label">Hợp đồng</div>
                  </div>
                </div>
                <div class="donut-legend">${legendHtml}</div>
              </div>
            </div>
          </div>

          <div class="card animate-in" style="--delay:300ms">
            <div class="card-header">
              <h3 class="card-title">Thống kê hợp đồng 6 tháng gần nhất</h3>
              <span class="cell-sub">Tổng: ${CD.formatCompactVND(kpis.totalValue)}</span>
            </div>
            <div class="card-body">
              ${buildMonthlyChart(monthlyStats)}
              <div style="margin-top:18px;padding-top:14px;border-top:1px solid #f1f5f9;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px">
                <div class="bar-row">
                  <div class="bar-meta">
                    <span class="cell-sub">Tiến độ xử lý yêu cầu</span>
                    <strong>${reqDone}/${requestStats.total} (${reqPct}%)</strong>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill" data-target-width="${reqPct}%" style="width:0%;background:linear-gradient(90deg,#2563eb,#38bdf8)"></div>
                  </div>
                </div>
                <div class="bar-row">
                  <div class="bar-meta">
                    <span class="cell-sub">Nghiệm thu hoàn tất</span>
                    <strong>${handoverStats.CONFIRMED_BY_CUSTOMER}/${handoverStats.total} (${handoverPct}%)</strong>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill" data-target-width="${handoverPct}%" style="width:0%;background:linear-gradient(90deg,#10b981,#34d399)"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="grid-2">
          <div class="card animate-in" style="--delay:340ms">
            <div class="card-header">
              <h3 class="card-title">Hoạt động gần đây</h3>
              <span class="cell-sub">${recentActivities.length} bản ghi mới nhất</span>
            </div>
            ${activitiesHtml}
          </div>

          <div class="card animate-in" style="--delay:380ms">
            <div class="card-header">
              <h3 class="card-title">Trung tâm cảnh báo & Việc cần xử lý</h3>
              <span class="badge ${alerts.length > 0 ? 'badge-expiring_soon' : 'badge-active'}">${alerts.length} cảnh báo</span>
            </div>
            ${alertsHtml}
          </div>
        </section>

        <section class="card animate-in" style="--delay:420ms">
          <div class="card-header">
            <h3 class="card-title">Danh sách hợp đồng sắp hết hạn (≤ 30 ngày)</h3>
            <a class="btn btn-outline btn-sm" href="/contracts">Xem tất cả hợp đồng</a>
          </div>
          ${expiringTableHtml}
        </section>`;

      // Count-up KPI numbers + bar animations
      root.querySelectorAll('[data-countup]').forEach((el) => {
        CD.animateCountUp(el, Number(el.dataset.countup), (v) => String(Math.round(v)));
      });
      root.querySelectorAll('[data-countup-vnd]').forEach((el) => {
        CD.animateCountUp(el, Number(el.dataset.countupVnd), (v) => CD.formatCompactVND(v));
      });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          root.querySelectorAll('.bar-fill[data-target-width]').forEach((el) => {
            el.style.width = el.dataset.targetWidth;
          });
          root.querySelectorAll('.month-bar-fill[data-target-height]').forEach((el) => {
            el.style.height = el.dataset.targetHeight;
          });
        });
      });
    } catch (err) {
      root.innerHTML = `<div class="card">${CD.renderError(err.message, 'onclick="window.__reloadDashboard()"')}</div>`;
    }
  }

  window.__reloadDashboard = () => loadDashboard(window.CDCurrentUser);
  CDInitPage(['ADMIN'], loadDashboard);
})();
