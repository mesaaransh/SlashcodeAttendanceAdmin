/* ============================================================
   Dashboard Page
   ============================================================ */

const DashboardPage = {
  async render(container) {
    App.setPageTitle('Dashboard');

    // Show skeleton while loading
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-title">Overview of your attendance system</div>
      </div>
      <div class="stats-grid">
        ${this._skeletonStats()}
      </div>
      <div class="section-title">Recent Attendance</div>
      ${Components.skeleton(6)}
    `;

    try {
      const stats = await API.getStats();
      this._renderContent(container, stats);
    } catch (err) {
      Components.toast(err.message, 'error');
    }
  },

  _renderContent(container, stats) {
    const companyIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg>';
    const usersIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
    const deviceIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>';
    const attendanceIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
    const codeIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
    const locationIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>';

    const totalCompanies = stats.total_companies ?? stats.companies ?? 0;
    const totalEmployees = stats.total_employees ?? stats.employees ?? stats.total_users ?? stats.users ?? 0;
    const activeDevices = stats.active_devices ?? stats.devices ?? 0;
    const todayAttendance = stats.today_attendance ?? stats.attendance_today ?? 0;
    const activePairingCodes = stats.active_pairing_codes ?? stats.pairing_codes ?? 0;
    const totalLocations = stats.total_locations ?? stats.locations ?? 0;
    const recentAttendance = stats.recent_attendance || [];

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-title">Overview of your attendance system</div>
      </div>

      <div class="stats-grid">
        ${Components.statCard({ icon: companyIcon, value: totalCompanies, label: 'Total Companies', color: 'primary' })}
        ${Components.statCard({ icon: usersIcon, value: totalEmployees, label: 'Total Employees', color: 'success' })}
        ${Components.statCard({ icon: deviceIcon, value: activeDevices, label: 'Active Devices', color: 'warning' })}
        ${Components.statCard({ icon: attendanceIcon, value: todayAttendance, label: "Today's Attendance", color: 'danger' })}
      </div>

      <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); max-width: 520px;">
        ${Components.statCard({ icon: codeIcon, value: activePairingCodes, label: 'Active Pairing Codes', color: 'primary' })}
        ${Components.statCard({ icon: locationIcon, value: totalLocations, label: 'Total Locations', color: 'success' })}
      </div>

      <div class="section-title">Recent Attendance</div>
      <div id="recent-attendance-table">
        ${recentAttendance.length > 0 ? Components.dataTable({
          columns: [
            { key: 'id', label: 'ID' },
            { key: 'employee_name', label: 'Employee', render: (v, r) => Components._esc(v || r.user_name || '—') },
            { key: 'type', label: 'Type', render: (v) => Components.badge(v || '—', v === 'IN' ? 'in' : 'out') },
            { key: 'confidence', label: 'Confidence', render: (v) => v != null ? `${(v * 100).toFixed(0)}%` : '—' },
            { key: 'scanned_at', label: 'Time', render: (v) => Components.formatDateTime(v || '') },
            { key: 'device_name', label: 'Device', render: (v) => Components._esc(v || '—') }
          ],
          data: recentAttendance.slice(0, 10)
        }) : Components.emptyState('No recent attendance records found')}
      </div>
    `;
  },

  _skeletonStats() {
    let html = '';
    for (let i = 0; i < 4; i++) {
      html += `
        <div class="stat-card">
          <div class="skeleton" style="width:44px;height:44px;border-radius:8px;"></div>
          <div style="flex:1">
            <div class="skeleton" style="width:60px;height:28px;margin-bottom:8px;border-radius:4px;"></div>
            <div class="skeleton" style="width:100px;height:14px;border-radius:4px;"></div>
          </div>
        </div>
      `;
    }
    return html;
  }
};
