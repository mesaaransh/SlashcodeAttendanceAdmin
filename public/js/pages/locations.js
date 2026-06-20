/* ============================================================
   Locations Page
   ============================================================ */

const LocationsPage = {
  _companies: [],

  async render(container) {
    App.setPageTitle('Locations');

    container.innerHTML = `
      ${Components.pageHeader('Manage locations across companies', '<button class="btn btn-primary" id="add-location-btn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add Location</button>')}
      <div id="location-filters"></div>
      <div id="locations-table">${Components.skeleton(5)}</div>
    `;

    document.getElementById('add-location-btn').addEventListener('click', () => this._openModal());

    // Load companies for filter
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
    const el = document.getElementById('location-filters');
    if (!el) return;
    el.innerHTML = Components.filterBar([
      {
        type: 'select', name: 'company_id', label: 'Company',
        options: this._companies.map(c => ({ value: c.id, label: c.name })),
        placeholder: 'All Companies'
      }
    ], 'location-filter-bar');

    el.querySelector('[name="company_id"]')?.addEventListener('change', () => this._loadData());
  },

  async _loadData() {
    const companyId = document.querySelector('#location-filter-bar [name="company_id"]')?.value || '';
    try {
      const data = await API.getLocations(companyId);
      const locations = Array.isArray(data) ? data : (data.locations || data.data || []);
      this._renderTable(locations);
    } catch (err) {
      Components.toast(err.message, 'error');
    }
  },

  _renderTable(locations) {
    const el = document.getElementById('locations-table');
    if (!el) return;

    el.innerHTML = Components.dataTable({
      columns: [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name', render: (v) => `<strong>${Components._esc(v)}</strong>` },
        { key: 'address', label: 'Address', render: (v) => Components._esc(v || '—') },
        { key: 'company_name', label: 'Company', render: (v, r) => {
          const name = v || (this._companies.find(c => c.id === r.company_id) || {}).name || '—';
          return Components._esc(name);
        }},
        { key: 'created_at', label: 'Created', render: (v) => Components.formatDate(v) },
        { key: '_actions', label: 'Actions', render: (_, row) => `
          <div class="table-actions">
            <button class="btn btn-ghost btn-xs" onclick='LocationsPage._openModal(${JSON.stringify(row).replace(/'/g, "&#39;")})'>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Edit
            </button>
            <button class="btn btn-ghost btn-xs" style="color:var(--accent-danger)" onclick="LocationsPage._confirmDelete('${row.id}', '${Components._esc(row.name)}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              Delete
            </button>
          </div>
        `}
      ],
      data: locations
    });
  },

  _openModal(existing = null) {
    const isEdit = !!existing;
    const companyOpts = this._companies.map(c =>
      `<option value="${c.id}" ${existing && existing.company_id == c.id ? 'selected' : ''}>${Components._esc(c.name)}</option>`
    ).join('');

    Components.modal({
      title: isEdit ? 'Edit Location' : 'Add Location',
      content: `
        <div class="form-group">
          <label for="loc-name">Location Name</label>
          <input type="text" id="loc-name" class="form-control" placeholder="Enter location name"
                 value="${isEdit ? Components._esc(existing.name) : ''}">
        </div>
        <div class="form-group">
          <label for="loc-address">Address</label>
          <input type="text" id="loc-address" class="form-control" placeholder="Enter address"
                 value="${isEdit ? Components._esc(existing.address || '') : ''}">
        </div>
        <div class="form-group">
          <label for="loc-company">Company</label>
          <select id="loc-company" class="form-control">
            <option value="">Select Company</option>
            ${companyOpts}
          </select>
        </div>
      `,
      saveText: isEdit ? 'Update' : 'Create',
      onSave: async (overlay, close) => {
        const name = overlay.querySelector('#loc-name').value.trim();
        const address = overlay.querySelector('#loc-address').value.trim();
        const company_id = overlay.querySelector('#loc-company').value;

        if (!name) { Components.toast('Location name is required', 'warning'); return; }
        if (!company_id) { Components.toast('Please select a company', 'warning'); return; }

        const saveBtn = overlay.querySelector('[data-action="save"]');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving…';

        try {
          const payload = { name, address, company_id: company_id };
          if (isEdit) {
            await API.updateLocation(existing.id, payload);
            Components.toast('Location updated successfully', 'success');
          } else {
            await API.createLocation(payload);
            Components.toast('Location created successfully', 'success');
          }
          close();
          this.render(document.getElementById('page-content'));
        } catch (err) {
          Components.toast(err.message, 'error');
          saveBtn.disabled = false;
          saveBtn.textContent = isEdit ? 'Update' : 'Create';
        }
      }
    });
  },

  _confirmDelete(id, name) {
    Components.confirm({
      title: 'Delete Location',
      message: `Are you sure you want to delete "${name}"? This cannot be undone.`,
      onConfirm: async () => {
        try {
          await API.deleteLocation(id);
          Components.toast('Location deleted successfully', 'success');
          this.render(document.getElementById('page-content'));
        } catch (err) {
          Components.toast(err.message, 'error');
        }
      }
    });
  }
};
