/* ============================================================
   Users (Employees) Page
   ============================================================ */

const UsersPage = {
  _companies: [],

  async render(container) {
    App.setPageTitle('Employees');

    container.innerHTML = `
      ${Components.pageHeader('Manage employee records', '<button class="btn btn-primary" id="add-user-btn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add Employee</button>')}
      <div id="user-filters"></div>
      <div id="users-table">${Components.skeleton(5)}</div>
    `;

    document.getElementById('add-user-btn').addEventListener('click', () => this._openModal());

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
    const el = document.getElementById('user-filters');
    if (!el) return;
    el.innerHTML = Components.filterBar([
      {
        type: 'select', name: 'company_id', label: 'Company',
        options: this._companies.map(c => ({ value: c.id, label: c.name })),
        placeholder: 'All Companies'
      },
      {
        type: 'select', name: 'status', label: 'Status',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' }
        ],
        placeholder: 'All Statuses'
      }
    ], 'user-filter-bar');

    const bar = document.getElementById('user-filter-bar');
    bar.querySelectorAll('select, input').forEach(inp => {
      inp.addEventListener('change', () => this._loadData());
    });
  },

  async _loadData() {
    const bar = document.getElementById('user-filter-bar');
    const filters = {};
    if (bar) {
      const companyId = bar.querySelector('[name="company_id"]')?.value;
      const status = bar.querySelector('[name="status"]')?.value;
      if (companyId) filters.company_id = companyId;
      if (status) filters.status = status;
    }

    try {
      const data = await API.getUsers(filters);
      const users = Array.isArray(data) ? data : (data.users || data.data || []);
      this._renderTable(users);
    } catch (err) {
      Components.toast(err.message, 'error');
    }
  },

  _renderTable(users) {
    const el = document.getElementById('users-table');
    if (!el) return;

    el.innerHTML = Components.dataTable({
      columns: [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name', render: (v) => `<strong>${Components._esc(v)}</strong>` },
        { key: 'employee_id', label: 'Employee ID', render: (v) => `<span class="mono">${Components._esc(v || '—')}</span>` },
        { key: 'email', label: 'Email', render: (v) => Components._esc(v || '—') },
        { key: 'company_name', label: 'Company', render: (v, r) => {
          const name = v || (this._companies.find(c => c.id === r.company_id) || {}).name || '—';
          return Components._esc(name);
        }},
        { key: 'status', label: 'Status', render: (v) => Components.badge(v || 'active', v || 'active') },
        { key: '_actions', label: 'Actions', render: (_, row) => `
          <div class="table-actions">
            <button class="btn btn-ghost btn-xs" onclick='UsersPage._openModal(${JSON.stringify(row).replace(/'/g, "&#39;")})'>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Edit
            </button>
            <button class="btn btn-ghost btn-xs" style="color:var(--accent-danger)" onclick="UsersPage._confirmDelete('${row.id}', '${Components._esc(row.name)}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              Delete
            </button>
          </div>
        `}
      ],
      data: users
    });
  },

  _openModal(existing = null) {
    const isEdit = !!existing;
    const companyOpts = this._companies.map(c =>
      `<option value="${c.id}" ${existing && existing.company_id == c.id ? 'selected' : ''}>${Components._esc(c.name)}</option>`
    ).join('');

    Components.modal({
      title: isEdit ? 'Edit Employee' : 'Add Employee',
      content: `
        <div class="form-row">
          <div class="form-group">
            <label for="user-name">Full Name</label>
            <input type="text" id="user-name" class="form-control" placeholder="John Doe"
                   value="${isEdit ? Components._esc(existing.name) : ''}">
          </div>
          <div class="form-group">
            <label for="user-empid">Employee ID</label>
            <input type="text" id="user-empid" class="form-control" placeholder="EMP001"
                   value="${isEdit ? Components._esc(existing.employee_id || '') : ''}">
          </div>
        </div>
        <div class="form-group">
          <label for="user-email">Email</label>
          <input type="email" id="user-email" class="form-control" placeholder="john@example.com"
                 value="${isEdit ? Components._esc(existing.email || '') : ''}">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="user-company">Company</label>
            <select id="user-company" class="form-control">
              <option value="">Select Company</option>
              ${companyOpts}
            </select>
          </div>
          <div class="form-group">
            <label for="user-status">Status</label>
            <select id="user-status" class="form-control">
              <option value="active" ${existing && existing.status === 'active' ? 'selected' : ''}>Active</option>
              <option value="inactive" ${existing && existing.status === 'inactive' ? 'selected' : ''}>Inactive</option>
            </select>
          </div>
        </div>
      `,
      saveText: isEdit ? 'Update' : 'Create',
      onSave: async (overlay, close) => {
        const name = overlay.querySelector('#user-name').value.trim();
        const employee_id = overlay.querySelector('#user-empid').value.trim();
        const email = overlay.querySelector('#user-email').value.trim();
        const company_id = overlay.querySelector('#user-company').value;
        const status = overlay.querySelector('#user-status').value;

        if (!name) { Components.toast('Name is required', 'warning'); return; }
        if (!company_id) { Components.toast('Please select a company', 'warning'); return; }

        const saveBtn = overlay.querySelector('[data-action="save"]');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving…';

        try {
          const payload = { name, employee_id, email, company_id: company_id, status };
          if (isEdit) {
            await API.updateUser(existing.id, payload);
            Components.toast('Employee updated successfully', 'success');
          } else {
            await API.createUser(payload);
            Components.toast('Employee created successfully', 'success');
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
      title: 'Delete Employee',
      message: `Are you sure you want to delete "${name}"? This cannot be undone.`,
      onConfirm: async () => {
        try {
          await API.deleteUser(id);
          Components.toast('Employee deleted successfully', 'success');
          this.render(document.getElementById('page-content'));
        } catch (err) {
          Components.toast(err.message, 'error');
        }
      }
    });
  }
};
