import React, { useCallback, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/AuthContext';
import { useFavorites } from '../hooks/useFavorites';
import { listContractsApi } from '../services/contractService';
import ContractCard from '../components/ContractCard';
import LoadingView from '../components/LoadingView';
import EmptyState from '../components/EmptyState';
import ErrorView from '../components/ErrorView';
import { COLORS } from '../theme/tokens';

const STATUS_FILTERS = [
  { key: '', label: 'Tất cả' },
  { key: 'DRAFT', label: 'Nháp' },
  { key: 'PENDING_APPROVAL', label: 'Chờ duyệt' },
  { key: 'ACTIVE', label: 'Hiệu lực' },
  { key: 'EXPIRING_SOON', label: 'Sắp hết hạn' },
  { key: 'EXPIRED', label: 'Hết hạn' },
  { key: 'TERMINATED', label: 'Thanh lý' },
];

export default function ContractListScreen({ navigation }) {
  const { user } = useAuth();
  const { isFavorite, toggleFavorite, reloadFavorites } = useFavorites(user?._id);

  const [contracts, setContracts] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchContracts = useCallback(
    async ({ isRefresh = false, q = search, status = statusFilter } = {}) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const params = {};
        if (q.trim()) params.q = q.trim();
        if (status) params.status = status;
        const data = await listContractsApi(params);
        setContracts(data?.items || []);
      } catch (err) {
        setError(err?.message || 'Không thể tải danh sách hợp đồng.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, statusFilter]
  );

  useFocusEffect(
    useCallback(() => {
      reloadFavorites();
      fetchContracts();
    }, [reloadFavorites, fetchContracts])
  );

  const handleSelectStatus = (key) => {
    setStatusFilter(key);
    fetchContracts({ status: key, q: search });
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchBarWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textSoft} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm mã hoặc tiêu đề hợp đồng..."
            placeholderTextColor={COLORS.textSoft}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            onSubmitEditing={() => fetchContracts({ q: search, status: statusFilter })}
          />
          {search ? (
            <TouchableOpacity
              onPress={() => {
                setSearch('');
                fetchContracts({ q: '', status: statusFilter });
              }}
            >
              <Ionicons name="close-circle" size={18} color={COLORS.textSoft} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key || 'ALL'}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => handleSelectStatus(f.key)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading && !refreshing ? (
        <LoadingView message="Đang đồng bộ danh sách hợp đồng..." />
      ) : error ? (
        <ErrorView message={error} onRetry={() => fetchContracts()} />
      ) : (
        <FlatList
          data={contracts}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchContracts({ isRefresh: true })}
              colors={[COLORS.primary]}
            />
          }
          renderItem={({ item }) => (
            <ContractCard
              contract={item}
              favorite={isFavorite(item._id)}
              onToggleFavorite={() => toggleFavorite(item._id)}
              onPress={() =>
                navigation.navigate('ContractDetail', { contractId: item._id })
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="folder-open-outline"
              title="Chưa có hợp đồng phù hợp"
              message="Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
            />
          }
        />
      )}

      {user?.role === 'STAFF' ? (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('ContractForm', {})}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  searchBarWrap: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  chipsRow: {
    paddingTop: 10,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: 14,
    paddingBottom: 88,
  },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
