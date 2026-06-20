/* ============================================================
   Components — Reusable UI Component Factory
   ============================================================ */

const Components = {

  /* ── Toast Notification ── */
  toast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const icons = {
      success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
      error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
      warning: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    };

    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `
      <span class="toast-icon">${icons[type] || icons.success}</span>
      <span class="toast-message">${this._esc(message)}</span>
    `;
    container.appendChild(el);

    setTimeout(() => {
      el.classList.add('toast-dismiss');
      setTimeout(() => el.remove(), 300);
    }, 4000);
  },

  /* ── Modal Dialog ── */
  modal({ title, content, onSave, onClose, saveText = 'Save', saveClass = 'btn-primary' }) {
    const container = document.getElementById('modal-container');
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    const closeModal = () => {
      overlay.remove();
      if (onClose) onClose();
    };

    overlay.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h3>${this._esc(title)}</h3>
          <button class="modal-close" data-action="close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">${content}</div>
        <div class="modal-footer">
          <button class="btn btn-ghost" data-action="cancel">Cancel</button>
          ${onSave ? `<button class="btn ${saveClass}" data-action="save">${this._esc(saveText)}</button>` : ''}
        </div>
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
      if (e.target.closest('[data-action="close"]') || e.target.closest('[data-action="cancel"]')) closeModal();
      if (e.target.closest('[data-action="save"]') && onSave) {
        onSave(overlay, closeModal);
      }
    });

    container.appendChild(overlay);
    const firstInput = overlay.querySelector('input, select, textarea');
    if (firstInput) setTimeout(() => firstInput.focus(), 100);

    return { close: closeModal, el: overlay };
  },

  /* ── Confirm Dialog ── */
  confirm({ title, message, onConfirm, confirmText = 'Delete', confirmClass = 'btn-danger' }) {
    return this.modal({
      title: title || 'Confirm Action',
      content: `<p style="color: var(--text-secondary); font-size: 14px; line-height: 1.6;">${this._esc(message)}</p>`,
      saveText: confirmText,
      saveClass: confirmClass,
      onSave: (overlay, close) => {
        onConfirm();
        close();
      }
    });
  },

  /* ── Stat Card ── */
  statCard({ icon, value, label, color = 'primary' }) {
    return `
      <div class="stat-card stat-${color}">
        <div class="stat-card-icon">${icon}</div>
        <div class="stat-card-content">
          <div class="stat-card-value">${this._esc(String(value))}</div>
          <div class="stat-card-label">${this._esc(label)}</div>
        </div>
      </div>
    `;
  },

  /* ── Data Table ── */
  dataTable({ columns, data, onRowClick, id = '' }) {
    if (!data || data.length === 0) {
      return this.emptyState('No data found', 'table');
    }

    const headerCells = columns.map(c => `<th>${this._esc(c.label)}</th>`).join('');
    const rows = data.map((row, rowIdx) => {
      const cells = columns.map(c => {
        const val = row[c.key];
        const rendered = c.render ? c.render(val, row, rowIdx) : this._esc(val ?? '—');
        return `<td>${rendered}</td>`;
      }).join('');
      return `<tr data-row-idx="${rowIdx}">${cells}</tr>`;
    }).join('');

    const tableId = id ? `id="${id}"` : '';
    return `
      <div class="table-container">
        <table class="data-table" ${tableId}>
          <thead><tr>${headerCells}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  },

  /* ── Badge ── */
  badge(text, type) {
    const t = (type || text || '').toString().toLowerCase();
    return `<span class="badge badge-${t}">${this._esc(text)}</span>`;
  },

  /* ── Empty State ── */
  emptyState(message, icon = 'default') {
    const icons = {
      table: '<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
      default: '<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
    };
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${icons[icon] || icons.default}</div>
        <div class="empty-state-title">Nothing here yet</div>
        <div class="empty-state-message">${this._esc(message)}</div>
      </div>
    `;
  },

  /* ── Page Header ── */
  pageHeader(title, actions = '') {
    return `
      <div class="page-header">
        <div class="page-header-title">${this._esc(title)}</div>
        <div class="page-header-actions">${actions}</div>
      </div>
    `;
  },

  /* ── Filter Bar ── */
  filterBar(filters, id = 'filter-bar') {
    const items = filters.map(f => {
      let input = '';
      if (f.type === 'select') {
        const opts = (f.options || []).map(o => {
          const optVal = typeof o === 'object' ? o.value : o;
          const optLabel = typeof o === 'object' ? o.label : o;
          const selected = f.value && f.value == optVal ? 'selected' : '';
          return `<option value="${this._esc(optVal)}" ${selected}>${this._esc(optLabel)}</option>`;
        }).join('');
        input = `<select class="form-control" name="${f.name}"><option value="">${this._esc(f.placeholder || 'All')}</option>${opts}</select>`;
      } else if (f.type === 'date') {
        input = `<input type="date" class="form-control" name="${f.name}" value="${f.value || ''}" placeholder="${this._esc(f.placeholder || '')}">`;
      } else {
        input = `<input type="text" class="form-control" name="${f.name}" value="${this._esc(f.value || '')}" placeholder="${this._esc(f.placeholder || '')}">`;
      }
      return `<div class="filter-group"><label>${this._esc(f.label)}</label>${input}</div>`;
    }).join('');

    return `<div class="filter-bar" id="${id}">${items}</div>`;
  },

  /* ── Pagination ── */
  pagination({ page, totalPages, onChange }) {
    if (totalPages <= 1) return '';

    let buttons = '';

    // Previous
    buttons += `<button class="pagination-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
    </button>`;

    // Page numbers
    const range = [];
    const delta = 2;
    const start = Math.max(1, page - delta);
    const end = Math.min(totalPages, page + delta);

    if (start > 1) {
      range.push(1);
      if (start > 2) range.push('...');
    }
    for (let i = start; i <= end; i++) range.push(i);
    if (end < totalPages) {
      if (end < totalPages - 1) range.push('...');
      range.push(totalPages);
    }

    range.forEach(p => {
      if (p === '...') {
        buttons += `<span class="pagination-info">…</span>`;
      } else {
        buttons += `<button class="pagination-btn ${p === page ? 'active' : ''}" data-page="${p}">${p}</button>`;
      }
    });

    // Next
    buttons += `<button class="pagination-btn" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
    </button>`;

    return `<div class="pagination" id="pagination">${buttons}</div>`;
  },

  /* ── Skeleton Loading ── */
  skeleton(rows = 5) {
    let html = '<div class="table-container">';
    for (let i = 0; i < rows; i++) {
      html += `
        <div class="skeleton-row">
          <div class="skeleton skeleton-cell w-sm"></div>
          <div class="skeleton skeleton-cell w-lg"></div>
          <div class="skeleton skeleton-cell w-md"></div>
          <div class="skeleton skeleton-cell w-md"></div>
          <div class="skeleton skeleton-cell w-sm"></div>
        </div>
      `;
    }
    html += '</div>';
    return html;
  },

  /* ── Format helpers ── */
  formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  },

  formatDateTime(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  },

  /* ── HTML escape ── */
  _esc(str) {
    if (str === null || str === undefined) return '';
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
  }
};
