/* ============================================================
   Devices Page
   ============================================================ */

const DevicesPage = {
  _companies: [],

  async render(container) {
    App.setPageTitle('Devices');

    container.innerHTML = `
      ${Components.pageHeader('Manage registered devices', '')}
      <div id="device-filters"></div>
      <div id="devices-table">${Components.skeleton(5)}</div>
    `;

    try {
      const cData = await API.getCompanies();
      this._companies = Array.isArray(cData) ? cData : (cData.companies || cData.data || []);
    } catch (e) {
      this._companies = [];
    }

    this._renderFilters();
    await this._loadData();
  },

  _renderFilters() {
    const el = document.getElementById('device-filters');
    if (!el) return;
    el.innerHTML = Components.filterBar([
      {
        type: 'select', name: 'company_id', label: 'Company',
        options: this._companies.map(c => ({ value: c.id, label: c.name })),
        placeholder: 'All Companies'
      }
    ], 'device-filter-bar');

    document.querySelector('#device-filter-bar [name="company_id"]')?.addEventListener('change', () => this._loadData());
  },

  async _loadData() {
    const companyId = document.querySelector('#device-filter-bar [name="company_id"]')?.value || '';
    try {
      const data = await API.getDevices(companyId);
      const devices = Array.isArray(data) ? data : (data.devices || data.data || []);
      this._renderTable(devices);
    } catch (err) {
      Components.toast(err.message, 'error');
    }
  },

  _renderTable(devices) {
    const el = document.getElementById('devices-table');
    if (!el) return;

    el.innerHTML = Components.dataTable({
      columns: [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name', render: (v) => `<strong>${Components._esc(v || '—')}</strong>` },
        { key: 'uuid', label: 'UUID', render: (v) => v ? `<span class="mono" style="font-size:11px;">${Components._esc(v.substring(0, 12))}…</span>` : '—' },
        { key: 'company_name', label: 'Company', render: (v, r) => {
          const name = v || (this._companies.find(c => c.id === r.company_id) || {}).name || '—';
          return Components._esc(name);
        }},
        { key: 'location_name', label: 'Location', render: (v) => Components._esc(v || '—') },
        { key: 'app_version', label: 'App Version', render: (v) => v ? `<span class="mono">${Components._esc(v)}</span>` : '—' },
        { key: 'is_active', label: 'Status', render: (v) => {
          const state = v ? 'active' : 'inactive';
          return Components.badge(state, state);
        }},
        { key: 'paired_at', label: 'Paired At', render: (v) => Components.formatDateTime(v) },
        { key: '_actions', label: 'Actions', render: (_, row) => {
          const isActive = !!row.is_active;
          if (isActive) {
            return `<button class="btn btn-ghost btn-xs" style="color:var(--accent-warning)" onclick="DevicesPage._toggleDevice('${row.id}', false)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
              Deactivate
            </button>`;
          } else {
            return `<button class="btn btn-ghost btn-xs" style="color:var(--accent-success)" onclick="DevicesPage._toggleDevice('${row.id}', true)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              Activate
            </button>`;
          }
        }}
      ],
      data: devices
    });
  },

  async _toggleDevice(id, activate) {
    try {
      if (activate) {
        await API.activateDevice(id);
        Components.toast('Device activated', 'success');
      } else {
        await API.deactivateDevice(id);
        Components.toast('Device deactivated', 'success');
      }
      this.render(document.getElementById('page-content'));
    } catch (err) {
      Components.toast(err.message, 'error');
    }
  }
};
