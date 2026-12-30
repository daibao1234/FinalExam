import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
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
import {
  deleteContractApi,
  getContractDetailApi,
  submitContractApi,
} from '../services/contractService';
import { createHandoverApi, updateHandoverApi } from '../services/handoverService';
import AvatarInitials from '../components/AvatarInitials';
import StatusBadge from '../components/StatusBadge';
import LoadingView from '../components/LoadingView';
import ErrorView from '../components/ErrorView';
import {
  COLORS,
  REQUEST_TYPE_LABELS,
  formatDate,
  formatVND,
} from '../theme/tokens';

export default function ContractDetailScreen({ route, navigation }) {
  const { contractId } = route.params;
  const { user } = useAuth();
  const { isFavorite, toggleFavorite, reloadFavorites } = useFavorites(user?._id);

  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  // Handover Modal (STAFF)
  const [handoverModal, setHandoverModal] = useState(false);
  const [hTitle, setHTitle] = useState('');
  const [hNote, setHNote] = useState('');
  const [hUrl, setHUrl] = useState('');
  const [hStatus, setHStatus] = useState('IN_PROGRESS');

  const fetchDetail = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const data = await getContractDetailApi(contractId);
        setContract(data);
      } catch (err) {
        setError(err?.message || 'Không thể tải chi tiết hợp đồng.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [contractId]
  );

  useFocusEffect(
    useCallback(() => {
      reloadFavorites();
      fetchDetail();
    }, [reloadFavorites, fetchDetail])
  );

  const handleSubmitForApproval = () => {
    Alert.alert('Trình duyệt hợp đồng', 'Gửi hợp đồng nháp này lên Admin phê duyệt?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Trình duyệt',
        onPress: async () => {
          setBusyAction(true);
          try {
            await submitContractApi(contractId);
            Alert.alert('Thành công', 'Đã trình hợp đồng lên Admin phê duyệt.');
            fetchDetail(true);
          } catch (err) {
            Alert.alert('Lỗi', err?.message || 'Không thể trình duyệt.');
          } finally {
            setBusyAction(false);
          }
        },
      },
    ]);
  };

  const handleDeleteDraft = () => {
    Alert.alert('Xóa bản nháp', 'Bạn chắc chắn muốn xóa hợp đồng nháp này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          setBusyAction(true);
          try {
            await deleteContractApi(contractId);
            navigation.goBack();
          } catch (err) {
            Alert.alert('Lỗi', err?.message || 'Không thể xóa hợp đồng.');
          } finally {
            setBusyAction(false);
          }
        },
      },
    ]);
  };

  const handleCreateHandover = async () => {
    if (busyAction) return;
    if (!hTitle.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên mốc bàn giao.');
      return;
    }
    setBusyAction(true);
    try {
      await createHandoverApi(contractId, {
        milestoneTitle: hTitle.trim(),
        note: hNote.trim(),
        evidenceUrl: hUrl.trim(),
        status: hStatus,
      });
      setHandoverModal(false);
      setHTitle('');
      setHNote('');
      setHUrl('');
      setHStatus('IN_PROGRESS');
      Alert.alert('Thành công', 'Đã cập nhật mốc bàn giao.');
      fetchDetail(true);
    } catch (err) {
      Alert.alert('Lỗi', err?.message || 'Không thể tạo mốc bàn giao.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleHandoverStatus = async (handoverId, status, confirmMsg) => {
    if (busyAction) return;
    setBusyAction(true);
    try {
      await updateHandoverApi(handoverId, { status });
      Alert.alert('Thành công', confirmMsg);
      fetchDetail(true);
    } catch (err) {
      Alert.alert('Lỗi', err?.message || 'Không thể cập nhật trạng thái.');
    } finally {
      setBusyAction(false);
    }
  };

  if (loading && !refreshing) {
    return <LoadingView message="Đang tải chi tiết hợp đồng..." />;
  }

  if (error || !contract) {
    return <ErrorView message={error || 'Không tìm thấy hợp đồng.'} onRetry={() => fetchDetail()} />;
  }

  const canRequest =
    ['STAFF', 'CUSTOMER'].includes(user?.role) &&
    ['ACTIVE', 'EXPIRING_SOON', 'EXPIRED'].includes(contract.status);

  const fav = isFavorite(contract._id);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchDetail(true)}
            colors={[COLORS.primary]}
          />
        }
      >
        <View style={styles.card}>
          <View style={styles.headRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1 }}>
              <Text style={styles.code}>{contract.contractCode}</Text>
              <StatusBadge status={contract.status} />
              <View style={styles.versionPill}>
                <Text style={styles.versionText}>v{contract.version || 1}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => toggleFavorite(contract._id)}>
              <Ionicons
                name={fav ? 'bookmark' : 'bookmark-outline'}
                size={24}
                color={fav ? COLORS.warning : COLORS.textSoft}
              />
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>{contract.title}</Text>

          {contract.rejectionReason ? (
            <View style={styles.rejectAlert}>
              <Text style={styles.rejectTitle}>Lý do Admin từ chối trước đó:</Text>
              <Text style={styles.rejectText}>{contract.rejectionReason}</Text>
            </View>
          ) : null}

          {contract.pendingRequest ? (
            <View style={styles.pendingAlert}>
              <Text style={styles.pendingText}>
                Đang có yêu cầu{' '}
                {REQUEST_TYPE_LABELS[contract.pendingRequest.requestType] ||
                  contract.pendingRequest.requestType}{' '}
                chờ Admin duyệt (tối đa 1 yêu cầu PENDING mỗi hợp đồng).
              </Text>
            </View>
          ) : null}

          <View style={styles.infoGrid}>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Giá trị</Text>
              <Text style={[styles.infoValue, { color: COLORS.primary }]}>
                {formatVND(contract.value)}
              </Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Ngày hết hạn</Text>
              <Text style={styles.infoValue}>{formatDate(contract.endDate)}</Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Bắt đầu</Text>
              <Text style={styles.infoValue}>{formatDate(contract.startDate)}</Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Phiên bản</Text>
              <Text style={styles.infoValue}>v{contract.version || 1}</Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            {user?.role === 'STAFF' && contract.status === 'DRAFT' ? (
              <>
                <TouchableOpacity
                  style={[styles.btn, styles.btnPrimary]}
                  onPress={handleSubmitForApproval}
                  disabled={busyAction}
                >
                  <Text style={styles.btnText}>Trình duyệt</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnOutline]}
                  onPress={() => navigation.navigate('ContractForm', { contract })}
                  disabled={busyAction}
                >
                  <Text style={styles.btnOutlineText}>Sửa nháp</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnDanger]}
                  onPress={handleDeleteDraft}
                  disabled={busyAction}
                >
                  <Text style={styles.btnText}>Xóa</Text>
                </TouchableOpacity>
              </>
            ) : null}

            {canRequest ? (
              <TouchableOpacity
                style={[styles.btn, styles.btnPrimary]}
                onPress={() =>
                  navigation.navigate('RequestForm', {
                    contractId: contract._id,
                    contractCode: contract.contractCode,
                    currentEndDate: contract.endDate,
                  })
                }
              >
                <Ionicons name="add-circle-outline" size={16} color="#FFFFFF" style={{ marginRight: 5 }} />
                <Text style={styles.btnText}>Gửi yêu cầu</Text>
              </TouchableOpacity>
            ) : null}

            {user?.role === 'STAFF' ? (
              <TouchableOpacity
                style={[styles.btn, styles.btnOutline]}
                onPress={() => setHandoverModal(true)}
              >
                <Text style={styles.btnOutlineText}>+ Bàn giao</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Đối tác & Điều khoản</Text>
          <View style={styles.partnerRow}>
            <AvatarInitials name={contract.partnerId?.companyName || 'DT'} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={styles.partnerName}>{contract.partnerId?.companyName || '—'}</Text>
              <Text style={styles.partnerSub}>
                MST: {contract.partnerId?.taxCode || '—'} · {contract.partnerId?.phone || ''}
              </Text>
              <Text style={styles.partnerSub}>
                Phụ trách: {contract.assignedStaffId?.name || '—'}
              </Text>
            </View>
          </View>
          <Text style={styles.termsText}>
            {contract.termsSummary || 'Chưa có tóm tắt điều khoản.'}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Nhật ký bàn giao ({(contract.handovers || []).length})
          </Text>
          {(contract.handovers || []).length === 0 ? (
            <Text style={styles.mutedText}>Chưa có mốc bàn giao nào.</Text>
          ) : (
            (contract.handovers || []).map((h) => (
              <View key={h._id} style={styles.timelineItem}>
                <View style={styles.timelineHead}>
                  <Text style={styles.timelineTitle}>{h.milestoneTitle}</Text>
                  <StatusBadge status={h.status} />
                </View>
                {h.note ? <Text style={styles.timelineNote}>{h.note}</Text> : null}
                {h.evidenceUrl ? (
                  <TouchableOpacity
                    onPress={() => Linking.openURL(h.evidenceUrl).catch(() => {})}
                  >
                    <Text style={styles.linkText}>Mở URL minh chứng ↗</Text>
                  </TouchableOpacity>
                ) : null}
                <Text style={styles.metaSmall}>
                  Cập nhật: {h.updatedBy?.name || '—'} · {formatDate(h.updatedAt)}
                </Text>

                {user?.role === 'CUSTOMER' && h.status === 'SUBMITTED' ? (
                  <TouchableOpacity
                    style={[styles.inlineBtn, { backgroundColor: COLORS.success }]}
                    onPress={() =>
                      handleHandoverStatus(
                        h._id,
                        'CONFIRMED_BY_CUSTOMER',
                        'Đã xác nhận đã nhận bàn giao!'
                      )
                    }
                    disabled={busyAction}
                  >
                    <Text style={styles.btnText}>Xác nhận đã nhận bàn giao</Text>
                  </TouchableOpacity>
                ) : null}

                {user?.role === 'STAFF' && h.status === 'IN_PROGRESS' ? (
                  <TouchableOpacity
                    style={[styles.inlineBtn, { backgroundColor: COLORS.primary }]}
                    onPress={() =>
                      handleHandoverStatus(
                        h._id,
                        'SUBMITTED',
                        'Đã gửi mốc bàn giao chờ khách hàng xác nhận.'
                      )
                    }
                    disabled={busyAction}
                  >
                    <Text style={styles.btnText}>Gửi khách hàng xác nhận</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Lịch sử yêu cầu ({(contract.requests || []).length})
          </Text>
          {(contract.requests || []).length === 0 ? (
            <Text style={styles.mutedText}>Chưa có yêu cầu thay đổi nào.</Text>
          ) : (
            (contract.requests || []).map((r) => (
              <View key={r._id} style={styles.timelineItem}>
                <View style={styles.timelineHead}>
                  <Text style={styles.timelineTitle}>
                    {REQUEST_TYPE_LABELS[r.requestType] || r.requestType}
                  </Text>
                  <StatusBadge status={r.status} />
                </View>
                <Text style={styles.timelineNote}>{r.reason}</Text>
                {r.proposedEndDate ? (
                  <Text style={styles.metaHighlight}>
                    Hạn mới đề xuất: {formatDate(r.proposedEndDate)}
                  </Text>
                ) : null}
                {r.reviewNote ? (
                  <Text style={styles.metaSmall}>Phản hồi Admin: {r.reviewNote}</Text>
                ) : null}
                <Text style={styles.metaSmall}>
                  {r.requestedBy?.name || '—'} ({r.requesterRole}) · {formatDate(r.createdAt)}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Modal tạo mốc bàn giao (STAFF) */}
      <Modal visible={handoverModal} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Thêm mốc bàn giao / nghiệm thu</Text>

            <Text style={styles.inputLabel}>Tên mốc bàn giao *</Text>
            <TextInput
              style={styles.input}
              placeholder="Bàn giao đợt 2..."
              value={hTitle}
              onChangeText={setHTitle}
            />

            <Text style={styles.inputLabel}>Trạng thái</Text>
            <View style={styles.segmentRow}>
              {[
                { key: 'IN_PROGRESS', label: 'Đang làm' },
                { key: 'SUBMITTED', label: 'Gửi khách XN' },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.segmentBtn, hStatus === opt.key && styles.segmentActive]}
                  onPress={() => setHStatus(opt.key)}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      hStatus === opt.key && styles.segmentTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>URL minh chứng (http:// hoặc https://)</Text>
            <TextInput
              style={styles.input}
              placeholder="https://example.com/minh-chung"
              autoCapitalize="none"
              value={hUrl}
              onChangeText={setHUrl}
            />

            <Text style={styles.inputLabel}>Ghi chú</Text>
            <TextInput
              style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
              placeholder="Chi tiết tiến độ..."
              multiline
              value={hNote}
              onChangeText={setHNote}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.btn, styles.btnOutline, { flex: 1 }]}
                onPress={() => setHandoverModal(false)}
                disabled={busyAction}
              >
                <Text style={styles.btnOutlineText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnPrimary, { flex: 1 }]}
                onPress={handleCreateHandover}
                disabled={busyAction}
              >
                {busyAction ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.btnText}>Lưu</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 14, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  headRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  code: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  versionPill: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  versionText: { fontSize: 11, fontWeight: '700', color: '#3730A3' },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginBottom: 12, lineHeight: 24 },
  rejectAlert: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginBottom: 12,
  },
  rejectTitle: { fontSize: 12, fontWeight: '700', color: '#991B1B', marginBottom: 2 },
  rejectText: { fontSize: 13, color: '#991B1B' },
  pendingAlert: {
    backgroundColor: COLORS.warningSoft,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 12,
  },
  pendingText: { fontSize: 12, color: '#92400E', fontWeight: '500' },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  infoBox: {
    width: '48%',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 10,
    padding: 10,
  },
  infoLabel: { fontSize: 11, color: COLORS.textMuted, marginBottom: 2 },
  infoValue: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 9,
  },
  btnPrimary: { backgroundColor: COLORS.primary },
  btnDanger: { backgroundColor: COLORS.danger },
  btnOutline: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.borderStrong },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  btnOutlineText: { color: COLORS.text, fontWeight: '700', fontSize: 13 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginBottom: 12 },
  partnerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  partnerName: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  partnerSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  termsText: { fontSize: 13, color: '#334155', lineHeight: 20 },
  mutedText: { fontSize: 13, color: COLORS.textMuted },
  timelineItem: {
    backgroundColor: COLORS.surfaceSubtle,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  timelineHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  timelineTitle: { flex: 1, fontSize: 13, fontWeight: '700', color: COLORS.text },
  timelineNote: { fontSize: 13, color: '#334155', marginBottom: 4 },
  linkText: { fontSize: 12, color: COLORS.primary, fontWeight: '600', marginBottom: 4 },
  metaHighlight: { fontSize: 12, color: COLORS.primary, fontWeight: '700', marginBottom: 3 },
  metaSmall: { fontSize: 11, color: COLORS.textMuted },
  inlineBtn: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 20,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginBottom: 14 },
  inputLabel: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 12,
    backgroundColor: COLORS.surfaceSubtle,
  },
  segmentRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  segmentText: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  segmentTextActive: { color: COLORS.primary },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
