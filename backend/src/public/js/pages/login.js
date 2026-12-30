(function () {
  // Nếu đã có phiên đăng nhập hợp lệ thì điều hướng thẳng theo role
  if (CD.getToken()) {
    CD.apiFetch('/api/auth/me', { skipAuthRedirect: true })
      .then((user) => {
        window.location.href = user.role === 'ADMIN' ? '/dashboard' : '/my-contracts';
      })
      .catch(() => {
        CD.clearSession();
      });
  }

  const form = document.getElementById('login-form');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const toggleBtn = document.getElementById('toggle-password');
  const errorBox = document.getElementById('login-error');
  const submitBtn = document.getElementById('btn-login');

  if (toggleBtn && passwordInput) {
    toggleBtn.addEventListener('click', () => {
      const isHidden = passwordInput.type === 'password';
      passwordInput.type = isHidden ? 'text' : 'password';
      toggleBtn.classList.toggle('active', isHidden);
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('hidden');

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      errorBox.textContent = 'Vui lòng nhập đầy đủ email và mật khẩu.';
      errorBox.classList.remove('hidden');
      return;
    }

    CD.setButtonLoading(submitBtn, true, 'Đang đăng nhập...');
    try {
      const data = await CD.apiFetch('/api/auth/login', {
        method: 'POST',
        skipAuthRedirect: true,
        body: JSON.stringify({ email, password }),
      });

      CD.setSession(data.token, data.user);
      window.location.href = data.user.role === 'ADMIN' ? '/dashboard' : '/my-contracts';
    } catch (err) {
      errorBox.textContent = err.message || 'Email hoặc mật khẩu không đúng.';
      errorBox.classList.remove('hidden');
    } finally {
      CD.setButtonLoading(submitBtn, false);
    }
  });
})();
