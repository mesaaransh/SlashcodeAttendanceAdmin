/* ============================================================
   Companies Page
   ============================================================ */

const CompaniesPage = {
  async render(container) {
    App.setPageTitle('Companies');

    container.innerHTML = `
      ${Components.pageHeader('Manage your registered companies', '<button class="btn btn-primary" id="add-company-btn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add Company</button>')}
      <div id="companies-table">${Components.skeleton(5)}</div>
    `;

    document.getElementById('add-company-btn').addEventListener('click', () => this._openModal());
    await this._loadData(container);
  },

  async _loadData(container) {
    try {
      const data = await API.getCompanies();
      const companies = Array.isArray(data) ? data : (data.companies || data.data || []);
      this._renderTable(companies);
    } catch (err) {
      Components.toast(err.message, 'error');
    }
  },

  _renderTable(companies) {
    const el = document.getElementById('companies-table');
    if (!el) return;

    el.innerHTML = Components.dataTable({
      columns: [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name', render: (v) => `<strong>${Components._esc(v)}</strong>` },
        { key: 'locations_count', label: 'Locations', render: (v) => v ?? '—' },
        { key: 'employees_count', label: 'Employees', render: (v) => v ?? '—' },
        { key: 'devices_count', label: 'Devices', render: (v) => v ?? '—' },
        { key: 'created_at', label: 'Created', render: (v) => Components.formatDate(v) },
        { key: '_actions', label: 'Actions', render: (_, row) => `
          <div class="table-actions">
            <button class="btn btn-ghost btn-xs" onclick="CompaniesPage._openModal(${JSON.stringify(row).replace(/"/g, '&quot;')})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Edit
            </button>
            <button class="btn btn-ghost btn-xs" style="color:var(--accent-danger)" onclick="CompaniesPage._confirmDelete('${row.id}', '${Components._esc(row.name)}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              Delete
            </button>
          </div>
        `}
      ],
      data: companies
    });
  },

  _openModal(existing = null) {
    const isEdit = !!existing;
    Components.modal({
      title: isEdit ? 'Edit Company' : 'Add Company',
      content: `
        <div class="form-group">
          <label for="company-name">Company Name</label>
          <input type="text" id="company-name" class="form-control" placeholder="Enter company name"
                 value="${isEdit ? Components._esc(existing.name) : ''}" required>
        </div>
      `,
      saveText: isEdit ? 'Update' : 'Create',
      onSave: async (overlay, close) => {
        const name = overlay.querySelector('#company-name').value.trim();
        if (!name) {
          Components.toast('Company name is required', 'warning');
          return;
        }
        const saveBtn = overlay.querySelector('[data-action="save"]');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving…';

        try {
          if (isEdit) {
            await API.updateCompany(existing.id, { name });
            Components.toast('Company updated successfully', 'success');
          } else {
            await API.createCompany({ name });
            Components.toast('Company created successfully', 'success');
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
      title: 'Delete Company',
      message: `Are you sure you want to delete "${name}"? This action cannot be undone and will remove all associated data.`,
      onConfirm: async () => {
        try {
          await API.deleteCompany(id);
          Components.toast('Company deleted successfully', 'success');
          this.render(document.getElementById('page-content'));
        } catch (err) {
          Components.toast(err.message, 'error');
        }
      }
    });
  }
};
