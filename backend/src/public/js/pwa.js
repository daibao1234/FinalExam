(function () {
  const INSTALLED_STORAGE_KEY = 'cd_pwa_installed';
  const DISPLAY_MODE_QUERIES = [
    '(display-mode: standalone)',
    '(display-mode: fullscreen)',
    '(display-mode: minimal-ui)',
    '(display-mode: window-controls-overlay)',
  ];

  let deferredPrompt = null;
  let installedByEvent = false;
  let relatedAppInstalled = false;

  function isStandaloneMode() {
    const matchedDisplayMode = DISPLAY_MODE_QUERIES.some((query) => {
      try {
        return window.matchMedia(query).matches;
      } catch {
        return false;
      }
    });

    const iosStandalone = window.navigator.standalone === true;
    const androidAppReferrer =
      typeof document.referrer === 'string' &&
      document.referrer.startsWith('android-app://');
    const inReactNativeWebView = Boolean(window.ReactNativeWebView);

    return (
      matchedDisplayMode ||
      iosStandalone ||
      androidAppReferrer ||
      inReactNativeWebView
    );
  }

  function readInstalledFlag() {
    try {
      return window.localStorage.getItem(INSTALLED_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  function writeInstalledFlag(installed) {
    try {
      if (installed) {
        window.localStorage.setItem(INSTALLED_STORAGE_KEY, '1');
      } else {
        window.localStorage.removeItem(INSTALLED_STORAGE_KEY);
      }
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }

  function shouldHideInstallUI() {
    return (
      isStandaloneMode() ||
      installedByEvent ||
      relatedAppInstalled ||
      readInstalledFlag()
    );
  }

  function getInstallButtons() {
    return document.querySelectorAll('[data-pwa-install]');
  }

  function getInstallWrappers() {
    return document.querySelectorAll('[data-pwa-hide-installed]');
  }

  function updateButtonsState() {
    const hideUI = shouldHideInstallUI();
    document.documentElement.classList.toggle('pwa-installed', hideUI);

    getInstallButtons().forEach((btn) => {
      if (hideUI) {
        btn.classList.add('hidden');
      } else {
        btn.classList.remove('hidden');
        const label = btn.querySelector('[data-pwa-label]');
        if (label) {
          label.textContent = deferredPrompt ? 'Cài đặt App (PWA)' : 'Tải App (PWA)';
        }
      }
    });

    getInstallWrappers().forEach((el) => {
      el.classList.toggle('hidden', hideUI);
    });
  }

  function checkRelatedInstalledApps() {
    if (typeof window.navigator.getInstalledRelatedApps !== 'function') {
      return;
    }
    window.navigator
      .getInstalledRelatedApps()
      .then((apps) => {
        if (Array.isArray(apps) && apps.length > 0) {
          relatedAppInstalled = true;
          writeInstalledFlag(true);
          updateButtonsState();
        }
      })
      .catch(() => {
        // Không ảnh hưởng luồng chính nếu API không khả dụng
      });
  }

  function ensureHelpModal() {
    let modal = document.getElementById('pwa-help-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'pwa-help-modal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal" style="max-width:520px">
        <div class="modal-header">
          <h3 class="modal-title">Cài đặt Contract Desk (PWA) cho PC & Android</h3>
          <button type="button" class="modal-close" data-pwa-close>×</button>
        </div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:12px">
          <div class="alert alert-info" style="margin-bottom:0">
            <div><strong>PWA</strong> cho phép cài ứng dụng trực tiếp từ trình duyệt lên cả <strong>máy tính (Windows)</strong> lẫn <strong>điện thoại Android</strong> như một app độc lập.</div>
          </div>
          <div class="pwa-guide-box">
            <strong>Trên PC (Chrome / Edge):</strong>
            <div>Bấm biểu tượng <strong>Cài đặt ứng dụng (Install)</strong> ở cuối thanh địa chỉ, hoặc vào menu <strong>⋮ → Ứng dụng → Cài đặt trang này làm ứng dụng</strong>.</div>
          </div>
          <div class="pwa-guide-box">
            <strong>Trên Android (Chrome):</strong>
            <div>Mở đường dẫn <strong>HTTPS</strong> của Website → bấm menu <strong>⋮ → Cài đặt ứng dụng</strong> (hoặc <em>Thêm vào màn hình chính</em>).</div>
          </div>
          <div class="pwa-guide-box" style="background:var(--warning-soft);border-color:#fde68a;color:#92400e">
            <strong>Lưu ý kết nối:</strong>
            <div>Trình duyệt chỉ bật hộp thoại cài đặt tự động khi mở qua <strong>localhost</strong> hoặc tên miền <strong>HTTPS</strong> (sau khi deploy Render/Railway).</div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-primary" data-pwa-close>Đã hiểu</button>
        </div>
      </div>`;
    document.body.appendChild(modal);

    modal.querySelectorAll('[data-pwa-close]').forEach((el) => {
      el.addEventListener('click', () => modal.classList.remove('open'));
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
    return modal;
  }

  async function handleInstallClick() {
    if (shouldHideInstallUI()) {
      updateButtonsState();
      if (window.CD?.showToast) {
        CD.showToast('Ứng dụng đã được cài đặt trên thiết bị này.', 'info');
      }
      return;
    }

    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          installedByEvent = true;
          writeInstalledFlag(true);
          updateButtonsState();
          if (window.CD?.showToast) {
            CD.showToast('Đang cài đặt Contract Desk lên thiết bị...', 'success');
          }
        }
      } catch {
        // Fallback sang hướng dẫn thủ công
        ensureHelpModal().classList.add('open');
      } finally {
        deferredPrompt = null;
        updateButtonsState();
      }
      return;
    }

    ensureHelpModal().classList.add('open');
  }

  // Đăng ký Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Không làm ảnh hưởng luồng chính nếu trình duyệt không hỗ trợ SW
      });
    });
  }

  // Nếu trình duyệt phát sự kiện beforeinstallprompt thì chắc chắn app CHƯA được cài
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!isStandaloneMode()) {
      installedByEvent = false;
      relatedAppInstalled = false;
      writeInstalledFlag(false);
    }
    updateButtonsState();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedByEvent = true;
    writeInstalledFlag(true);
    updateButtonsState();
    if (window.CD?.showToast) {
      CD.showToast('Đã cài đặt Contract Desk thành công!', 'success');
    }
  });

  // Theo dõi thay đổi chế độ hiển thị (standalone/fullscreen/...) theo thời gian thực
  DISPLAY_MODE_QUERIES.forEach((query) => {
    try {
      const mql = window.matchMedia(query);
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', updateButtonsState);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(updateButtonsState);
      }
    } catch {
      // Bỏ qua nếu trình duyệt không hỗ trợ
    }
  });

  // Cập nhật ngay cả trước DOMContentLoaded để tránh nhấp nháy nút tải trên app đã cài
  updateButtonsState();

  document.addEventListener('DOMContentLoaded', () => {
    getInstallButtons().forEach((btn) => {
      btn.addEventListener('click', handleInstallClick);
    });
    updateButtonsState();
    checkRelatedInstalledApps();
  });

  window.CDPWA = {
    install: handleInstallClick,
    isInstalled: shouldHideInstallUI,
    isStandalone: isStandaloneMode,
  };
})();
