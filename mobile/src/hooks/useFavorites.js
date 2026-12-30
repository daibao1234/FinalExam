import { useCallback, useEffect, useState } from 'react';
import { loadFavoriteIds, saveFavoriteIds } from '../storage/localStorage';

export function useFavorites(userId) {
  const [favoriteIds, setFavoriteIds] = useState([]);

  const reloadFavorites = useCallback(async () => {
    if (!userId) {
      setFavoriteIds([]);
      return;
    }
    const ids = await loadFavoriteIds(userId);
    setFavoriteIds(ids);
  }, [userId]);

  useEffect(() => {
    reloadFavorites();
  }, [reloadFavorites]);

  const toggleFavorite = useCallback(
    async (contractId) => {
      if (!userId || !contractId) return;
      setFavoriteIds((prev) => {
        const exists = prev.includes(contractId);
        const next = exists ? prev.filter((id) => id !== contractId) : [...prev, contractId];
        saveFavoriteIds(userId, next);
        return next;
      });
    },
    [userId]
  );

  const isFavorite = useCallback(
    (contractId) => favoriteIds.includes(contractId),
    [favoriteIds]
  );

  return { favoriteIds, isFavorite, toggleFavorite, reloadFavorites };
}
