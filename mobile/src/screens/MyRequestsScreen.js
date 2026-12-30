import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/AuthContext';
import { deleteRequestApi, listRequestsApi } from '../services/requestService';
import StatusBadge from '../components/StatusBadge';
import LoadingView from '../components/LoadingView';
import EmptyState from '../components/EmptyState';
import ErrorView from '../components/ErrorView';
import { COLORS, REQUEST_TYPE_LABELS, formatDate } from '../theme/tokens';

export default function MyRequestsScreen({ navigation }) {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchRequests = useCallback(
    async ({ isRefresh = false, status = statusFilter } = {}) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const params = status ? { status } : {};
        const data = await listRequestsApi(params);
        setRequests(data?.items || []);
      } catch (err) {
        setError(err?.message || 'Không thể tải danh sách yêu cầu.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter]
  );

  useFocusEffect(
    useCallback(() => {
      fetchRequests();
    }, [fetchRequests])
  );

  const handleDelete = (item) => {
    Alert.alert('Xóa yêu cầu', 'Bạn muốn xóa yêu cầu đang chờ duyệt này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteRequestApi(item._id);
            fetchRequests({ isRefresh: true });
          } catch (err) {
            Alert.alert('Lỗi', err?.message || 'Không thể xóa yêu cầu.');
          }
        },
      },
    ]);
  };

  const filters = [
    { key: '', label: 'Tất cả' },
    { key: 'PENDING', label: 'Chờ duyệt' },
    { key: 'APPROVED', label: 'Đã duyệt' },
    { key: 'REJECTED', label: 'Từ chối' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.filterBar}>
        {filters.map((f) => {
          const active = statusFilter === f.key;
          return (
            <TouchableOpacity
              key={f.key || 'ALL'}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => {
                setStatusFilter(f.key);
                fetchRequests({ status: f.key });
              }}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading && !refreshing ? (
        <LoadingView message="Đang tải yêu cầu & đề nghị..." />
      ) : error ? (
        <ErrorView message={error} onRetry={() => fetchRequests()} />
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchRequests({ isRefresh: true })}
              colors={[COLORS.primary]}
            />
          }
          renderItem={({ item }) => {
            const isOwner =
              String(item.requestedBy?._id || item.requestedBy) === String(user?._id);
            const canModify = isOwner && item.status === 'PENDING';

            return (
              <View style={styles.card}>
                <View style={styles.topRow}>
                  <TouchableOpacity
                    onPress={() =>
                      item.contractId?._id &&
                      navigation.navigate('ContractDetail', {
                        contractId: item.contractId._id,
                      })
                    }
                  >
                    <Text style={styles.code}>
                      {item.contractId?.contractCode || '—'} ·{' '}
                      {REQUEST_TYPE_LABELS[item.requestType] || item.requestType}
                    </Text>
                  </TouchableOpacity>
                  <StatusBadge status={item.status} />
                </View>

                <Text style={styles.reason}>{item.reason}</Text>

                {item.proposedEndDate ? (
                  <Text style={styles.highlight}>
                    Hạn mới đề xuất: {formatDate(item.proposedEndDate)}
                  </Text>
                ) : null}

                {item.reviewNote ? (
                  <View style={styles.reviewBox}>
                    <Text style={styles.reviewLabel}>Phản hồi Admin:</Text>
                    <Text style={styles.reviewText}>{item.reviewNote}</Text>
                  </View>
                ) : null}

                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>
                    {item.requestedBy?.name || '—'} ({item.requesterRole}) ·{' '}
                    {formatDate(item.createdAt)}
                  </Text>
                </View>

                {canModify ? (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.btnOutline}
                      onPress={() =>
                        navigation.navigate('RequestForm', {
                          existingRequest: item,
                          contractId: item.contractId?._id || item.contractId,
                          contractCode: item.contractId?.contractCode,
                          currentEndDate: item.contractId?.endDate,
                        })
                      }
                    >
                      <Text style={styles.btnOutlineText}>Sửa</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.btnDanger}
                      onPress={() => handleDelete(item)}
                    >
                      <Text style={styles.btnDangerText}>Xóa</Text>
                    </TouchableOpacity>
                  </View>
                ) : item.status === 'PENDING' ? (
                  <Text style={styles.waitingHint}>Đang chờ Admin phê duyệt</Text>
                ) : null}
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="paper-plane-outline"
              title="Chưa có yêu cầu nào"
              message="Nhấn nút + bên dưới để gửi đề nghị gia hạn, điều chỉnh hoặc thanh lý."
            />
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('RequestForm', {})}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  filterBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  chipTextActive: { color: '#FFFFFF' },
  list: { padding: 14, paddingBottom: 88 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  code: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  reason: { fontSize: 14, color: COLORS.text, lineHeight: 20, marginBottom: 6 },
  highlight: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginBottom: 6 },
  reviewBox: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 8,
    padding: 8,
    marginBottom: 6,
  },
  reviewLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  reviewText: { fontSize: 12, color: COLORS.text, marginTop: 2 },
  metaRow: { marginTop: 2 },
  metaText: { fontSize: 11, color: COLORS.textMuted },
  waitingHint: { fontSize: 11, color: '#B45309', fontWeight: '600', marginTop: 8 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  btnOutline: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  btnOutlineText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  btnDanger: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  btnDangerText: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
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
