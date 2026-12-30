import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../hooks/AuthContext';
import { useFavorites } from '../hooks/useFavorites';
import { listContractsApi } from '../services/contractService';
import ContractCard from '../components/ContractCard';
import LoadingView from '../components/LoadingView';
import EmptyState from '../components/EmptyState';
import ErrorView from '../components/ErrorView';
import { COLORS } from '../theme/tokens';

export default function FavoritesScreen({ navigation }) {
  const { user } = useAuth();
  const { favoriteIds, isFavorite, toggleFavorite, reloadFavorites } = useFavorites(user?._id);

  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchFavorites = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        await reloadFavorites();
        const data = await listContractsApi({ limit: 100 });
        setContracts(data?.items || []);
      } catch (err) {
        setError(err?.message || 'Không thể tải danh sách theo dõi.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [reloadFavorites]
  );

  useFocusEffect(
    useCallback(() => {
      fetchFavorites();
    }, [fetchFavorites])
  );

  const favoriteContracts = contracts.filter((c) => favoriteIds.includes(c._id));

  if (loading && !refreshing) {
    return <LoadingView message="Đang tải hợp đồng theo dõi..." />;
  }

  if (error) {
    return <ErrorView message={error} onRetry={() => fetchFavorites()} />;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={favoriteContracts}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchFavorites(true)}
            colors={[COLORS.primary]}
          />
        }
        renderItem={({ item }) => (
          <ContractCard
            contract={item}
            favorite={isFavorite(item._id)}
            onToggleFavorite={() => toggleFavorite(item._id)}
            onPress={() => navigation.navigate('ContractDetail', { contractId: item._id })}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="bookmark-outline"
            title="Chưa có hợp đồng yêu thích"
            message="Nhấn biểu tượng dấu trang trên hợp đồng để lưu theo dõi nhanh trên thiết bị này (lưu riêng theo từng tài khoản)."
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  list: { padding: 14, paddingBottom: 32 },
});
