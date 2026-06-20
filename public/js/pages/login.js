/* ============================================================
   Login Page
   ============================================================ */

const LoginPage = {
  render(container) {
    App.setPageTitle('');

    container.innerHTML = `
      <div class="login-wrapper">
        <div class="login-card">
          <div class="login-logo">
            <div class="login-logo-icon">
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
                <path d="M8 16L14 22L24 10" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
            <h1 class="login-title">Slashcode</h1>
            <p class="login-subtitle">Attendance Management System</p>
          </div>

          <div class="login-error" id="login-error"></div>

          <form id="login-form" autocomplete="on">
            <div class="form-group">
              <label for="login-username">Username</label>
              <input type="text" id="login-username" class="form-control"
                     placeholder="Enter your username" autocomplete="username" required>
            </div>
            <div class="form-group">
              <label for="login-password">Password</label>
              <input type="password" id="login-password" class="form-control"
                     placeholder="Enter your password" autocomplete="current-password" required>
            </div>
            <button type="submit" class="btn btn-primary" id="login-submit">
              Sign In
            </button>
          </form>
        </div>
      </div>
    `;

    const form = document.getElementById('login-form');
    const errorEl = document.getElementById('login-error');
    const submitBtn = document.getElementById('login-submit');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('login-username').value.trim();
      const password = document.getElementById('login-password').value;

      if (!username || !password) {
        errorEl.textContent = 'Please enter both username and password.';
        errorEl.classList.add('visible');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in…';
      errorEl.classList.remove('visible');

      try {
        const data = await API.login(username, password);
        API.setToken(data.token);
        window.location.hash = '#/dashboard';
      } catch (err) {
        errorEl.textContent = err.message || 'Invalid credentials. Please try again.';
        errorEl.classList.add('visible');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
      }
    });
  }
};
