import AsyncStorage from '@react-native-async-storage/async-storage';

// Tách riêng hoàn toàn theo từng userId để đăng xuất/đổi tài khoản không bao giờ lẫn dữ liệu
export function getFavoritesKey(userId) {
  return `contractdesk:favorites:${userId}`;
}

export function getDraftKey(userId, scope) {
  return `contractdesk:draft:${userId}:${scope}`;
}

export async function loadFavoriteIds(userId) {
  if (!userId) return [];
  try {
    const raw = await AsyncStorage.getItem(getFavoritesKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveFavoriteIds(userId, ids) {
  if (!userId) return;
  try {
    await AsyncStorage.setItem(getFavoritesKey(userId), JSON.stringify(ids));
  } catch {
    // ignore storage errors safely
  }
}

export async function loadDraft(userId, scope) {
  if (!userId || !scope) return null;
  try {
    const raw = await AsyncStorage.getItem(getDraftKey(userId, scope));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveDraft(userId, scope, data) {
  if (!userId || !scope) return;
  try {
    await AsyncStorage.setItem(
      getDraftKey(userId, scope),
      JSON.stringify({
        data,
        savedAt: new Date().toISOString(),
      })
    );
  } catch {
    // ignore storage errors safely
  }
}

export async function clearDraft(userId, scope) {
  if (!userId || !scope) return;
  try {
    await AsyncStorage.removeItem(getDraftKey(userId, scope));
  } catch {
    // ignore
  }
}

export function hasMeaningfulDraftData(data) {
  if (!data || typeof data !== 'object') return false;
  return Object.values(data).some((val) => String(val ?? '').trim().length > 0);
}
