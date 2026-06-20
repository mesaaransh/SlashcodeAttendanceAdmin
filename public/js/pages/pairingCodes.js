/* ============================================================
   Pairing Codes Page
   ============================================================ */

const PairingCodesPage = {
  _companies: [],
  _locations: [],

  async render(container) {
    App.setPageTitle('Pairing Codes');

    container.innerHTML = `
      ${Components.pageHeader('Manage device pairing codes', '<button class="btn btn-primary" id="gen-code-btn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Generate Code</button>')}
      <div id="pairing-filters"></div>
      <div id="pairing-table">${Components.skeleton(5)}</div>
    `;

    document.getElementById('gen-code-btn').addEventListener('click', () => this._openModal());

    try {
      const cData = await API.getCompanies();
      this._companies = Array.isArray(cData) ? cData : (cData.companies || cData.data || []);
    } catch (e) {
      this._companies = [];
    }

    try {
      const lData = await API.getLocations();
      this._locations = Array.isArray(lData) ? lData : (lData.locations || lData.data || []);
    } catch (e) {
      this._locations = [];
    }

    this._renderFilters();
    await this._loadData();
  },

  _renderFilters() {
    const el = document.getElementById('pairing-filters');
    if (!el) return;
    el.innerHTML = Components.filterBar([
      {
        type: 'select', name: 'status', label: 'Status',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'used', label: 'Used' },
          { value: 'revoked', label: 'Revoked' },
          { value: 'expired', label: 'Expired' }
        ],
        placeholder: 'All Statuses'
      },
      {
        type: 'select', name: 'company_id', label: 'Company',
        options: this._companies.map(c => ({ value: c.id, label: c.name })),
        placeholder: 'All Companies'
      }
    ], 'pairing-filter-bar');

    const bar = document.getElementById('pairing-filter-bar');
    bar.querySelectorAll('select').forEach(sel => {
      sel.addEventListener('change', () => this._loadData());
    });
  },

  async _loadData() {
    const bar = document.getElementById('pairing-filter-bar');
    const filters = {};
    if (bar) {
      const status = bar.querySelector('[name="status"]')?.value;
      const companyId = bar.querySelector('[name="company_id"]')?.value;
      if (status) filters.status = status;
      if (companyId) filters.company_id = companyId;
    }

    try {
      const data = await API.getPairingCodes(filters);
      const codes = Array.isArray(data) ? data : (data.pairing_codes || data.data || []);
      this._renderTable(codes);
    } catch (err) {
      Components.toast(err.message, 'error');
    }
  },

  _renderTable(codes) {
    const el = document.getElementById('pairing-table');
    if (!el) return;

    el.innerHTML = Components.dataTable({
      columns: [
        { key: 'id', label: 'ID' },
        { key: 'code', label: 'Code', render: (v) => `
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="mono">${Components._esc(v)}</span>
            <button class="copy-btn" onclick="PairingCodesPage._copyCode(this, '${Components._esc(v)}')" title="Copy code">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>
          </div>
        `},
        { key: 'company_name', label: 'Company', render: (v, r) => {
          const name = v || (this._companies.find(c => c.id === r.company_id) || {}).name || '—';
          return Components._esc(name);
        }},
        { key: 'location_name', label: 'Location', render: (v, r) => {
          const name = v || (this._locations.find(l => l.id === r.location_id) || {}).name || '—';
          return Components._esc(name);
        }},
        { key: 'status', label: 'Status', render: (v) => Components.badge(v || 'active', v || 'active') },
        { key: 'expires_at', label: 'Expires', render: (v) => Components.formatDateTime(v) },
        { key: 'device_id', label: 'Used By Device', render: (v) => v ? `#${v}` : '—' },
        { key: 'created_at', label: 'Created', render: (v) => Components.formatDate(v) },
        { key: '_actions', label: 'Actions', render: (_, row) => {
          const s = (row.status || '').toLowerCase();
          if (s === 'active') {
            return `<button class="btn btn-ghost btn-xs" style="color:var(--accent-danger)" onclick="PairingCodesPage._confirmRevoke('${row.id}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              Revoke
            </button>`;
          }
          return '<span style="color:var(--text-muted);font-size:12px;">—</span>';
        }}
      ],
      data: codes
    });
  },

  _copyCode(btn, code) {
    navigator.clipboard.writeText(code).then(() => {
      btn.classList.add('copied');
      btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
      setTimeout(() => {
        btn.classList.remove('copied');
        btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
      }, 2000);
      Components.toast('Code copied to clipboard', 'success');
    }).catch(() => {
      Components.toast('Failed to copy', 'error');
    });
  },

  _openModal() {
    const companyOpts = this._companies.map(c =>
      `<option value="${c.id}">${Components._esc(c.name)}</option>`
    ).join('');

    const modal = Components.modal({
      title: 'Generate Pairing Code',
      content: `
        <div class="form-group">
          <label for="pc-company">Company</label>
          <select id="pc-company" class="form-control">
            <option value="">Select Company</option>
            ${companyOpts}
          </select>
        </div>
        <div class="form-group">
          <label for="pc-location">Location</label>
          <select id="pc-location" class="form-control" disabled>
            <option value="">Select a company first</option>
          </select>
        </div>
        <div class="form-group">
          <label for="pc-expires">Expires At (optional)</label>
          <input type="datetime-local" id="pc-expires" class="form-control">
        </div>
      `,
      saveText: 'Generate',
      onSave: async (overlay, close) => {
        const company_id = overlay.querySelector('#pc-company').value;
        const location_id = overlay.querySelector('#pc-location').value;

        if (!company_id) { Components.toast('Please select a company', 'warning'); return; }
        if (!location_id) { Components.toast('Please select a location', 'warning'); return; }

        const saveBtn = overlay.querySelector('[data-action="save"]');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Generating…';

        try {
          const payload = { company_id: company_id, location_id: location_id };
          const expires = overlay.querySelector('#pc-expires').value;
          if (expires) payload.expires_at = new Date(expires).toISOString();

          await API.generatePairingCode(payload);
          Components.toast('Pairing code generated successfully', 'success');
          close();
          this.render(document.getElementById('page-content'));
        } catch (err) {
          Components.toast(err.message, 'error');
          saveBtn.disabled = false;
          saveBtn.textContent = 'Generate';
        }
      }
    });

    // Dynamic location loading on company change
    const companySelect = modal.el.querySelector('#pc-company');
    const locationSelect = modal.el.querySelector('#pc-location');

    companySelect.addEventListener('change', () => {
      const cid = companySelect.value;
      if (!cid) {
        locationSelect.disabled = true;
        locationSelect.innerHTML = '<option value="">Select a company first</option>';
        return;
      }
      const filtered = this._locations.filter(l => l.company_id == cid);
      locationSelect.disabled = false;
      locationSelect.innerHTML = '<option value="">Select Location</option>' +
        filtered.map(l => `<option value="${l.id}">${Components._esc(l.name)}</option>`).join('');
    });
  },

  _confirmRevoke(id) {
    Components.confirm({
      title: 'Revoke Pairing Code',
      message: 'Are you sure you want to revoke this pairing code? It will no longer be usable.',
      confirmText: 'Revoke',
      onConfirm: async () => {
        try {
          await API.revokePairingCode(id);
          Components.toast('Pairing code revoked', 'success');
          this.render(document.getElementById('page-content'));
        } catch (err) {
          Components.toast(err.message, 'error');
        }
      }
    });
  }
};
