(function () {
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_RE = /^\+?[0-9]{9,15}$/;

  // Nếu đã có phiên hợp lệ thì điều hướng thẳng theo role
  if (CD.getToken()) {
    CD.apiFetch('/api/auth/me', { skipAuthRedirect: true })
      .then((user) => {
        window.location.href = user.role === 'ADMIN' ? '/dashboard' : '/my-contracts';
      })
      .catch(() => {
        CD.clearSession();
      });
  }

  const tabSignin = document.getElementById('tab-signin');
  const tabSignup = document.getElementById('tab-signup');
  const tabSlider = document.getElementById('auth-tab-slider');
  const panelLogin = document.getElementById('panel-login');
  const panelRegister = document.getElementById('panel-register');
  const errorBox = document.getElementById('auth-error');
  const successBox = document.getElementById('auth-success');

  const loginForm = document.getElementById('login-form');
  const loginEmail = document.getElementById('login-email');
  const loginPassword = document.getElementById('login-password');
  const loginRemember = document.getElementById('login-remember');
  const loginBtn = document.getElementById('btn-login');

  const regForm = document.getElementById('register-form');
  const regName = document.getElementById('reg-name');
  const regPhone = document.getElementById('reg-phone');
  const regEmail = document.getElementById('reg-email');
  const regCompany = document.getElementById('reg-company');
  const regPassword = document.getElementById('reg-password');
  const regConfirm = document.getElementById('reg-confirm');
  const regBtn = document.getElementById('btn-register');
  const strengthBar = document.getElementById('pw-strength-bar');

  function clearBanners() {
    errorBox.classList.add('hidden');
    successBox.classList.add('hidden');
  }

  function showError(message) {
    successBox.classList.add('hidden');
    errorBox.textContent = message;
    errorBox.classList.remove('hidden');
  }

  function showSuccess(title, subtitle) {
    errorBox.classList.add('hidden');
    successBox.innerHTML = `<div><strong>${CD.escapeHtml(title)}</strong><div style="margin-top:2px;font-size:12.5px">${CD.escapeHtml(subtitle)}</div></div>`;
    successBox.classList.remove('hidden');
  }

  function setFieldError(inputId, message) {
    const input = document.getElementById(inputId);
    const errEl = document.getElementById(`err-${inputId}`);
    if (input) input.classList.toggle('input-invalid', Boolean(message));
    if (errEl) errEl.textContent = message || '';
  }

  function clearAllFieldErrors() {
    ['login-email', 'login-password', 'reg-name', 'reg-phone', 'reg-email', 'reg-company', 'reg-password', 'reg-confirm'].forEach((id) =>
      setFieldError(id, '')
    );
  }

  function switchMode(mode, { keepSuccess = false, updateUrl = true } = {}) {
    const isRegister = mode === 'register';
    tabSignin.classList.toggle('active', !isRegister);
    tabSignup.classList.toggle('active', isRegister);
    tabSignin.setAttribute('aria-selected', String(!isRegister));
    tabSignup.setAttribute('aria-selected', String(isRegister));
    if (tabSlider) {
      tabSlider.classList.toggle('is-right', isRegister);
    }

    panelLogin.classList.toggle('active', !isRegister);
    panelRegister.classList.toggle('active', isRegister);

    errorBox.classList.add('hidden');
    if (!keepSuccess) successBox.classList.add('hidden');
    clearAllFieldErrors();

    if (updateUrl && window.history?.replaceState) {
      const targetPath = isRegister ? '/register' : '/login';
      if (window.location.pathname !== targetPath) {
        window.history.replaceState({}, '', targetPath);
      }
    }
  }

  tabSignin.addEventListener('click', () => switchMode('login'));
  tabSignup.addEventListener('click', () => switchMode('register'));
  document.querySelectorAll('[data-switch-mode]').forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.switchMode));
  });

  // Hiện/ẩn mật khẩu cho cả 3 ô mật khẩu
  document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.togglePw);
      if (!target) return;
      const show = target.type === 'password';
      target.type = show ? 'text' : 'password';
      btn.classList.toggle('active', show);
    });
  });

  // Thanh đo độ mạnh mật khẩu trực quan khi đăng ký
  regPassword.addEventListener('input', () => {
    setFieldError('reg-password', '');
    const val = regPassword.value;
    let score = 0;
    if (val.length >= 6) score += 1;
    if (val.length >= 10) score += 1;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 1;
    if (/[0-9]/.test(val) || /[^A-Za-z0-9]/.test(val)) score += 1;

    const widths = ['0%', '28%', '55%', '80%', '100%'];
    const colors = ['transparent', '#e11d48', '#d97706', '#0ea5e9', '#10b981'];
    strengthBar.style.width = val.length === 0 ? '0%' : widths[Math.max(1, score)];
    strengthBar.style.background = colors[val.length === 0 ? 0 : Math.max(1, score)];
  });

  [loginEmail, loginPassword, regName, regPhone, regEmail, regConfirm].forEach((input) => {
    input.addEventListener('input', () => setFieldError(input.id, ''));
  });

  // Xử lý ĐĂNG NHẬP
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearBanners();
    clearAllFieldErrors();

    const email = loginEmail.value.trim();
    const password = loginPassword.value;
    let valid = true;

    if (!email) {
      setFieldError('login-email', 'Vui lòng nhập email.');
      valid = false;
    } else if (!EMAIL_RE.test(email)) {
      setFieldError('login-email', 'Email không đúng định dạng.');
      valid = false;
    }

    if (!password) {
      setFieldError('login-password', 'Vui lòng nhập mật khẩu.');
      valid = false;
    }

    if (!valid) {
      loginForm.classList.remove('shake');
      void loginForm.offsetWidth;
      loginForm.classList.add('shake');
      return;
    }

    CD.setButtonLoading(loginBtn, true, 'Đang đăng nhập...');
    try {
      const data = await CD.apiFetch('/api/auth/login', {
        method: 'POST',
        skipAuthRedirect: true,
        body: JSON.stringify({ email, password }),
      });

      CD.setSession(data.token, data.user, Boolean(loginRemember?.checked));
      CD.showToast(`Chào mừng ${data.user.name}!`, 'success');
      setTimeout(() => {
        window.location.href = data.user.role === 'ADMIN' ? '/dashboard' : '/my-contracts';
      }, 260);
    } catch (err) {
      showError(err.message || 'Email hoặc mật khẩu không đúng.');
    } finally {
      CD.setButtonLoading(loginBtn, false);
    }
  });

  // Xử lý ĐĂNG KÝ KHÁCH HÀNG (role luôn do Backend tự gán = CUSTOMER)
  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearBanners();
    clearAllFieldErrors();

    const name = regName.value.trim();
    const phone = regPhone.value.trim();
    const phoneDigits = phone.replace(/[\s\-().]/g, '');
    const email = regEmail.value.trim().toLowerCase();
    const companyName = regCompany.value.trim();
    const password = regPassword.value;
    const confirmPassword = regConfirm.value;

    let valid = true;
    if (!name || name.length < 2) {
      setFieldError('reg-name', 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự).');
      valid = false;
    }
    if (!phone) {
      setFieldError('reg-phone', 'Vui lòng nhập số điện thoại.');
      valid = false;
    } else if (!PHONE_RE.test(phoneDigits)) {
      setFieldError('reg-phone', 'Số điện thoại không hợp lệ (9–15 chữ số).');
      valid = false;
    }
    if (!email) {
      setFieldError('reg-email', 'Vui lòng nhập email.');
      valid = false;
    } else if (!EMAIL_RE.test(email)) {
      setFieldError('reg-email', 'Địa chỉ email không đúng định dạng.');
      valid = false;
    }
    if (!password || password.length < 6) {
      setFieldError('reg-password', 'Mật khẩu phải có tối thiểu 6 ký tự.');
      valid = false;
    }
    if (!confirmPassword) {
      setFieldError('reg-confirm', 'Vui lòng xác nhận mật khẩu.');
      valid = false;
    } else if (password !== confirmPassword) {
      setFieldError('reg-confirm', 'Mật khẩu xác nhận không trùng khớp.');
      valid = false;
    }

    if (!valid) {
      regForm.classList.remove('shake');
      void regForm.offsetWidth;
      regForm.classList.add('shake');
      return;
    }

    CD.setButtonLoading(regBtn, true, 'Đang tạo tài khoản...');
    try {
      await CD.apiFetch('/api/auth/register', {
        method: 'POST',
        skipAuthRedirect: true,
        body: JSON.stringify({
          name,
          email,
          phone,
          companyName,
          password,
          confirmPassword,
        }),
      });

      regForm.reset();
      strengthBar.style.width = '0%';
      loginEmail.value = email;
      loginPassword.value = '';

      CD.showToast('Đăng ký tài khoản khách hàng thành công!', 'success');
      switchMode('login', { keepSuccess: true });
      showSuccess(
        'Đăng ký tài khoản thành công!',
        'Chào mừng bạn đến với Contract Desk. Tài khoản khách hàng đã được tạo — vui lòng đăng nhập để bắt đầu.'
      );
      loginPassword.focus();
    } catch (err) {
      if (err.code === 'EMAIL_EXISTS') {
        setFieldError('reg-email', err.message);
      }
      showError(err.message || 'Không thể đăng ký tài khoản. Vui lòng thử lại.');
    } finally {
      CD.setButtonLoading(regBtn, false);
    }
  });

  // Khởi tạo đúng tab theo URL (/login hoặc /register)
  const initialMode = document.body.dataset.initialMode === 'register' ? 'register' : 'login';
  switchMode(initialMode, { updateUrl: false });
})();
