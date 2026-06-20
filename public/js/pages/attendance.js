/* ============================================================
   Attendance Page
   ============================================================ */

const AttendancePage = {
  _companies: [],
  _currentPage: 1,
  _totalPages: 1,
  _perPage: 20,

  async render(container) {
    App.setPageTitle('Attendance');

    container.innerHTML = `
      ${Components.pageHeader('View and export attendance records', '<button class="btn btn-success" id="export-csv-btn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Export CSV</button>')}
      <div id="attendance-filters"></div>
      <div id="attendance-table">${Components.skeleton(8)}</div>
      <div id="attendance-pagination"></div>
    `;

    document.getElementById('export-csv-btn').addEventListener('click', () => this._exportCSV());

    try {
      const cData = await API.getCompanies();
      this._companies = Array.isArray(cData) ? cData : (cData.companies || cData.data || []);
    } catch (e) {
      this._companies = [];
    }

    this._currentPage = 1;
    this._renderFilters();
    await this._loadData();
  },

  _renderFilters() {
    const el = document.getElementById('attendance-filters');
    if (!el) return;

    const today = new Date().toISOString().split('T')[0];

    el.innerHTML = Components.filterBar([
      { type: 'date', name: 'date_from', label: 'Date From', placeholder: 'Start date' },
      { type: 'date', name: 'date_to', label: 'Date To', value: today, placeholder: 'End date' },
      {
        type: 'select', name: 'company_id', label: 'Company',
        options: this._companies.map(c => ({ value: c.id, label: c.name })),
        placeholder: 'All Companies'
      },
      {
        type: 'select', name: 'type', label: 'Type',
        options: [
          { value: 'IN', label: 'IN' },
          { value: 'OUT', label: 'OUT' }
        ],
        placeholder: 'All Types'
      }
    ], 'attendance-filter-bar');

    const bar = document.getElementById('attendance-filter-bar');
    bar.querySelectorAll('select, input').forEach(inp => {
      inp.addEventListener('change', () => {
        this._currentPage = 1;
        this._loadData();
      });
    });
  },

  _getFilters() {
    const bar = document.getElementById('attendance-filter-bar');
    const filters = { page: this._currentPage, per_page: this._perPage };
    if (bar) {
      const dateFrom = bar.querySelector('[name="date_from"]')?.value;
      const dateTo = bar.querySelector('[name="date_to"]')?.value;
      const companyId = bar.querySelector('[name="company_id"]')?.value;
      const type = bar.querySelector('[name="type"]')?.value;
      if (dateFrom) filters.date_from = dateFrom;
      if (dateTo) filters.date_to = dateTo;
      if (companyId) filters.company_id = companyId;
      if (type) filters.type = type;
    }
    return filters;
  },

  async _loadData() {
    const filters = this._getFilters();
    try {
      const data = await API.getAttendance(filters);
      let records, total;

      if (Array.isArray(data)) {
        records = data;
        total = data.length;
      } else {
        records = data.attendance || data.records || data.data || [];
        total = data.total || data.total_count || records.length;
      }

      this._totalPages = Math.max(1, Math.ceil(total / this._perPage));
      this._renderTable(records);
      this._renderPagination();
    } catch (err) {
      Components.toast(err.message, 'error');
    }
  },

  _renderTable(records) {
    const el = document.getElementById('attendance-table');
    if (!el) return;

    el.innerHTML = Components.dataTable({
      columns: [
        { key: 'id', label: 'ID' },
        { key: 'employee_name', label: 'Employee', render: (v, r) => `<strong>${Components._esc(v || r.user_name || '—')}</strong>` },
        { key: 'employee_id', label: 'Employee ID', render: (v, r) => `<span class="mono">${Components._esc(v || r.user_employee_id || '—')}</span>` },
        { key: 'type', label: 'Type', render: (v) => {
          const t = (v || '').toUpperCase();
          return Components.badge(t || '—', t === 'IN' ? 'in' : 'out');
        }},
        { key: 'confidence', label: 'Confidence', render: (v) => {
          if (v == null) return '—';
          const pct = (parseFloat(v) * 100).toFixed(1);
          const color = pct >= 80 ? 'var(--accent-success)' : pct >= 50 ? 'var(--accent-warning)' : 'var(--accent-danger)';
          return `<span style="color:${color};font-weight:600;">${pct}%</span>`;
        }},
        { key: 'scanned_at', label: 'Scanned At', render: (v) => Components.formatDateTime(v) },
        { key: 'company_name', label: 'Company', render: (v) => Components._esc(v || '—') },
        { key: 'device_name', label: 'Device', render: (v) => Components._esc(v || '—') },
        { key: 'location_name', label: 'Location', render: (v) => Components._esc(v || '—') }
      ],
      data: records
    });
  },

  _renderPagination() {
    const el = document.getElementById('attendance-pagination');
    if (!el) return;

    el.innerHTML = Components.pagination({
      page: this._currentPage,
      totalPages: this._totalPages
    });

    el.querySelectorAll('.pagination-btn[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.dataset.page);
        if (p >= 1 && p <= this._totalPages && p !== this._currentPage) {
          this._currentPage = p;
          this._loadData();
          // Scroll table into view
          document.getElementById('attendance-table')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  },

  async _exportCSV() {
    const btn = document.getElementById('export-csv-btn');
    btn.disabled = true;
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg> Exporting…';

    try {
      const filters = this._getFilters();
      delete filters.page;
      delete filters.per_page;

      const blob = await API.exportAttendance(filters);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      Components.toast('Attendance data exported successfully', 'success');
    } catch (err) {
      Components.toast(err.message || 'Export failed', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Export CSV';
    }
  }
};
