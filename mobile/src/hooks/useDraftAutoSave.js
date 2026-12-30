import { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearDraft,
  hasMeaningfulDraftData,
  loadDraft,
  saveDraft,
} from '../storage/localStorage';

/**
 * Tự động lưu nháp form vào AsyncStorage gắn theo userId & scope (debounce 400ms).
 * Khi đăng xuất rồi đăng nhập lại đúng userId, form sẽ khôi phục lại bản nháp.
 */
export function useDraftAutoSave({
  userId,
  scope,
  initialValues,
  enabled = true,
  meaningfulKeys = null,
}) {
  const [values, setValues] = useState(initialValues);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [restoredFromDraft, setRestoredFromDraft] = useState(false);
  const timerRef = useRef(null);

  const checkMeaningful = useCallback(
    (data) => {
      if (!data || typeof data !== 'object') return false;
      if (Array.isArray(meaningfulKeys) && meaningfulKeys.length > 0) {
        return meaningfulKeys.some((key) => String(data[key] ?? '').trim().length > 0);
      }
      return hasMeaningfulDraftData(data);
    },
    [meaningfulKeys]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      if (!enabled || !userId || !scope) {
        if (active) setDraftLoaded(true);
        return;
      }
      const saved = await loadDraft(userId, scope);
      if (active && saved?.data && checkMeaningful(saved.data)) {
        setValues((prev) => {
          const merged = { ...prev };
          Object.keys(saved.data).forEach((key) => {
            if (saved.data[key] !== '' && saved.data[key] !== undefined && saved.data[key] !== null) {
              merged[key] = saved.data[key];
            }
          });
          return merged;
        });
        setRestoredFromDraft(true);
      }
      if (active) setDraftLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, [userId, scope, enabled, checkMeaningful]);

  useEffect(() => {
    if (!enabled || !draftLoaded || !userId || !scope) return undefined;
    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      if (checkMeaningful(values)) {
        saveDraft(userId, scope, values);
      }
    }, 400);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [values, enabled, draftLoaded, userId, scope, checkMeaningful]);

  const setField = useCallback((key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  const discardDraft = useCallback(async () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    await clearDraft(userId, scope);
    setRestoredFromDraft(false);
  }, [userId, scope]);

  const resetWithDiscard = useCallback(
    async (nextValues) => {
      await discardDraft();
      setValues(nextValues);
    },
    [discardDraft]
  );

  return {
    values,
    setValues,
    setField,
    draftLoaded,
    restoredFromDraft,
    discardDraft,
    resetWithDiscard,
  };
}
