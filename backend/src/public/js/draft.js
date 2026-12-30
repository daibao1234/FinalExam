(function () {
  function buildKey(userId, scope) {
    return `contractdesk:draft:${userId}:${scope}`;
  }

  function saveDraft(userId, scope, data) {
    if (!userId || !scope) return;
    try {
      const payload = {
        data,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(buildKey(userId, scope), JSON.stringify(payload));
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }

  function loadDraft(userId, scope) {
    if (!userId || !scope) return null;
    try {
      const raw = localStorage.getItem(buildKey(userId, scope));
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function clearDraft(userId, scope) {
    if (!userId || !scope) return;
    try {
      localStorage.removeItem(buildKey(userId, scope));
    } catch {
      // ignore
    }
  }

  function hasMeaningfulData(data) {
    return Object.values(data || {}).some((val) => String(val ?? '').trim().length > 0);
  }

  function createDebouncedSaver(fn, wait = 400) {
    let timer = null;
    return function (...args) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  }

  window.CDDraft = {
    buildKey,
    saveDraft,
    loadDraft,
    clearDraft,
    hasMeaningfulData,
    createDebouncedSaver,
  };
})();
