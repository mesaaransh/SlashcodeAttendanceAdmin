/* ============================================================
   App — SPA Router & Initialization
   ============================================================ */

const App = {
  routes: {
    '/login':         LoginPage,
    '/dashboard':     DashboardPage,
    '/companies':     CompaniesPage,
    '/locations':     LocationsPage,
    '/users':         UsersPage,
    '/pairing-codes': PairingCodesPage,
    '/devices':       DevicesPage,
    '/attendance':    AttendancePage
  },

  currentPage: null,

  init() {
    window.addEventListener('hashchange', () => this.route());
    this.route();
  },

  route() {
    const hash = window.location.hash.slice(1) || '/login';
    const token = API.getToken();

    // Auth guard
    if (!token && hash !== '/login') {
      window.location.hash = '#/login';
      return;
    }
    if (token && hash === '/login') {
      window.location.hash = '#/dashboard';
      return;
    }

    const Page = this.routes[hash];
    if (!Page) {
      window.location.hash = token ? '#/dashboard' : '#/login';
      return;
    }

    // Toggle sidebar / topbar visibility
    const sidebar = document.getElementById('sidebar');
    const topBar = document.getElementById('top-bar');
    const main = document.getElementById('main-content');

    if (hash === '/login') {
      sidebar.style.display = 'none';
      main.style.marginLeft = '0';
      topBar.style.display = 'none';
    } else {
      sidebar.style.display = 'flex';
      if (window.innerWidth > 768) {
        main.style.marginLeft = 'var(--sidebar-width)';
      } else {
        main.style.marginLeft = '0';
      }
      topBar.style.display = 'flex';
    }

    // Update active nav link
    document.querySelectorAll('.sidebar-link').forEach(link => {
      link.classList.toggle('active', link.dataset.route === hash);
    });

    // Render page with transition
    const container = document.getElementById('page-content');
    container.innerHTML = '';
    container.className = 'page-enter';

    Page.render(container);
    this.currentPage = Page;

    // Close mobile sidebar on navigation
    sidebar.classList.remove('open');
  },

  logout() {
    API.clearToken();
    window.location.hash = '#/login';
  },

  setPageTitle(title) {
    const titleEl = document.getElementById('page-title');
    if (titleEl) titleEl.textContent = title;
  }
};

/* ── Initialize ── */
document.addEventListener('DOMContentLoaded', () => {
  App.init();

  // Sidebar nav click handlers
  document.querySelectorAll('.sidebar-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.hash = '#' + link.dataset.route;
    });
  });

  // Logout
  document.getElementById('logout-btn')?.addEventListener('click', () => App.logout());

  // Mobile sidebar toggle
  document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  // Close mobile sidebar on outside click
  document.addEventListener('click', (e) => {
    const sidebar = document.getElementById('sidebar');
    const toggle = document.getElementById('sidebar-toggle');
    if (window.innerWidth <= 768 && sidebar.classList.contains('open')) {
      if (!sidebar.contains(e.target) && !toggle.contains(e.target)) {
        sidebar.classList.remove('open');
      }
    }
  });

  // Handle window resize
  window.addEventListener('resize', () => {
    const main = document.getElementById('main-content');
    const sidebar = document.getElementById('sidebar');
    if (window.innerWidth > 768) {
      main.style.marginLeft = sidebar.style.display !== 'none' ? 'var(--sidebar-width)' : '0';
      sidebar.classList.remove('open');
    } else {
      main.style.marginLeft = '0';
    }
  });
});
