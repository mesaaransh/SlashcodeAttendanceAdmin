/* ============================================================
   API Client — Slashcode Attendance Admin
   ============================================================ */

const API = {
  baseUrl: '/api/admin',

  getToken() {
    return localStorage.getItem('token');
  },

  setToken(token) {
    localStorage.setItem('token', token);
  },

  clearToken() {
    localStorage.removeItem('token');
  },

  async request(method, path, body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(`${this.baseUrl}${path}`, options);

    if (res.status === 401) {
      this.clearToken();
      window.location.hash = '#/login';
      throw new Error('Session expired');
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(err.error || err.message || 'Request failed');
    }

    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('text/csv')) {
      return res.blob();
    }

    if (res.status === 204) return null;

    return res.json();
  },

  get(path)       { return this.request('GET', path); },
  post(path, body) { return this.request('POST', path, body); },
  put(path, body)  { return this.request('PUT', path, body); },
  delete(path)     { return this.request('DELETE', path); },

  // ── Auth ──
  login(username, password) {
    return this.post('/auth/login', { username, password });
  },
  getMe() {
    return this.get('/auth/me');
  },
  changePassword(current_password, new_password) {
    return this.put('/auth/password', { current_password, new_password });
  },

  // ── Dashboard ──
  getStats() {
    return this.get('/dashboard');
  },

  // ── Companies ──
  getCompanies() {
    return this.get('/companies');
  },
  createCompany(data) {
    return this.post('/companies', data);
  },
  updateCompany(id, data) {
    return this.put(`/companies/${id}`, data);
  },
  deleteCompany(id) {
    return this.delete(`/companies/${id}`);
  },

  // ── Locations ──
  getLocations(companyId) {
    return this.get(`/locations${companyId ? `?company_id=${companyId}` : ''}`);
  },
  createLocation(data) {
    return this.post('/locations', data);
  },
  updateLocation(id, data) {
    return this.put(`/locations/${id}`, data);
  },
  deleteLocation(id) {
    return this.delete(`/locations/${id}`);
  },

  // ── Users ──
  getUsers(filters = {}) {
    const params = new URLSearchParams();
    if (filters.company_id) params.set('company_id', filters.company_id);
    if (filters.status) params.set('status', filters.status);
    const q = params.toString();
    return this.get(`/users${q ? `?${q}` : ''}`);
  },
  createUser(data) {
    return this.post('/users', data);
  },
  getUser(id) {
    return this.get(`/users/${id}`);
  },
  updateUser(id, data) {
    return this.put(`/users/${id}`, data);
  },
  deleteUser(id) {
    return this.delete(`/users/${id}`);
  },

  // ── Pairing Codes ──
  getPairingCodes(filters = {}) {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.company_id) params.set('company_id', filters.company_id);
    const q = params.toString();
    return this.get(`/pairing-codes${q ? `?${q}` : ''}`);
  },
  generatePairingCode(data) {
    return this.post('/pairing-codes', data);
  },
  revokePairingCode(id) {
    return this.delete(`/pairing-codes/${id}`);
  },

  // ── Devices ──
  getDevices(companyId) {
    return this.get(`/devices${companyId ? `?company_id=${companyId}` : ''}`);
  },
  getDevice(id) {
    return this.get(`/devices/${id}`);
  },
  deactivateDevice(id) {
    return this.put(`/devices/${id}`, { is_active: false });
  },
  activateDevice(id) {
    return this.put(`/devices/${id}`, { is_active: true });
  },

  // ── Attendance ──
  getAttendance(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params.set(k, v);
    });
    const q = params.toString();
    return this.get(`/attendance${q ? `?${q}` : ''}`);
  },
  exportAttendance(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params.set(k, v);
    });
    const token = this.getToken();
    return fetch(`${this.baseUrl}/attendance/export?${params.toString()}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    }).then(r => {
      if (!r.ok) throw new Error('Export failed');
      return r.blob();
    });
  }
};
