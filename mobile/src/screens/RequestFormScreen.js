import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../hooks/AuthContext';
import { useDraftAutoSave } from '../hooks/useDraftAutoSave';
import { listContractsApi } from '../services/contractService';
import { createRequestApi, updateRequestApi } from '../services/requestService';
import DraftBanner from '../components/DraftBanner';
import LoadingView from '../components/LoadingView';
import { COLORS, REQUEST_TYPE_LABELS, formatDate, toInputDate } from '../theme/tokens';

export default function RequestFormScreen({ route, navigation }) {
  const existingRequest = route.params?.existingRequest || null;
  const presetContractId = route.params?.contractId || '';
  const { user } = useAuth();

  const typeOptions =
    user?.role === 'STAFF'
      ? ['RENEW', 'AMENDMENT']
      : ['RENEW', 'AMENDMENT', 'TERMINATE'];

  const scope = existingRequest
    ? `request:edit:${existingRequest._id}`
    : `request:${presetContractId || 'new'}`;

  const initialValues = {
    contractId: presetContractId || '',
    requestType: existingRequest?.requestType || 'RENEW',
    proposedEndDate: existingRequest?.proposedEndDate
      ? toInputDate(existingRequest.proposedEndDate)
      : '',
    reason: existingRequest?.reason || '',
  };

  const {
    values,
    setField,
    restoredFromDraft,
    resetWithDiscard,
    discardDraft,
  } = useDraftAutoSave({
    userId: user?._id,
    scope,
    initialValues,
    meaningfulKeys: ['proposedEndDate', 'reason'],
  });

  const [contracts, setContracts] = useState([]);
  const [loadingContracts, setLoadingContracts] = useState(!existingRequest && !presetContractId);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      title: existingRequest ? 'Sửa yêu cầu (PENDING)' : 'Gửi yêu cầu thay đổi',
    });
  }, [navigation, existingRequest]);

  useEffect(() => {
    if (existingRequest || presetContractId) return;
    (async () => {
      try {
        const data = await listContractsApi({
          status: 'ACTIVE,EXPIRING_SOON,EXPIRED',
          limit: 50,
        });
        const items = data?.items || [];
        setContracts(items);
        if (!values.contractId && items.length > 0) {
          setField('contractId', items[0]._id);
        }
      } catch (err) {
        Alert.alert('Lỗi', err?.message || 'Không tải được danh sách hợp đồng.');
      } finally {
        setLoadingContracts(false);
      }
    })();
  }, []);

  const handleSubmit = async () => {
    if (submitting) return;
    const targetContractId = existingRequest
      ? existingRequest.contractId?._id || existingRequest.contractId
      : values.contractId || presetContractId;

    if (!targetContractId) {
      Alert.alert('Thiếu hợp đồng', 'Vui lòng chọn hợp đồng cần gửi yêu cầu.');
      return;
    }
    if (!values.reason.trim()) {
      Alert.alert('Thiếu nội dung', 'Vui lòng nhập lý do/nội dung đề nghị.');
      return;
    }
    if (values.requestType === 'RENEW' && !values.proposedEndDate.trim()) {
      Alert.alert('Thiếu ngày đề xuất', 'Yêu cầu gia hạn bắt buộc nhập ngày hết hạn mới (YYYY-MM-DD).');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        requestType: values.requestType,
        reason: values.reason.trim(),
      };
      if (values.requestType === 'RENEW') {
        payload.proposedEndDate = values.proposedEndDate.trim();
      }

      if (existingRequest) {
        await updateRequestApi(existingRequest._id, payload);
      } else {
        await createRequestApi({ ...payload, contractId: targetContractId });
      }

      await discardDraft();
      Alert.alert(
        'Thành công',
        existingRequest
          ? 'Đã cập nhật yêu cầu đang chờ duyệt.'
          : 'Đã gửi yêu cầu thành công! Admin sẽ xem xét trên Website.'
      );
      navigation.goBack();
    } catch (err) {
      Alert.alert('Không thể gửi yêu cầu', err?.message || 'Đã xảy ra lỗi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingContracts) {
    return <LoadingView message="Đang tải hợp đồng đủ điều kiện..." />;
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {restoredFromDraft ? (
          <DraftBanner onClear={() => resetWithDiscard(initialValues)} />
        ) : null}

        <View style={styles.card}>
          {presetContractId || existingRequest ? (
            <View style={styles.contractBox}>
              <Text style={styles.contractLabel}>Hợp đồng</Text>
              <Text style={styles.contractCode}>
                {route.params?.contractCode ||
                  existingRequest?.contractId?.contractCode ||
                  presetContractId}
              </Text>
              {route.params?.currentEndDate ? (
                <Text style={styles.contractSub}>
                  Hết hạn hiện tại: {formatDate(route.params.currentEndDate)}
                </Text>
              ) : null}
            </View>
          ) : (
            <>
              <Text style={styles.label}>Chọn hợp đồng *</Text>
              {contracts.length === 0 ? (
                <Text style={styles.emptyHint}>
                  Hiện chưa có hợp đồng ACTIVE/EXPIRING_SOON/EXPIRED để gửi yêu cầu.
                </Text>
              ) : (
                <View style={styles.listWrap}>
                  {contracts.map((c) => {
                    const selected = values.contractId === c._id;
                    return (
                      <TouchableOpacity
                        key={c._id}
                        style={[styles.selectRow, selected && styles.selectRowActive]}
                        onPress={() => setField('contractId', c._id)}
                      >
                        <Text style={[styles.selectCode, selected && { color: COLORS.primary }]}>
                          {c.contractCode} · {formatDate(c.endDate)}
                        </Text>
                        <Text style={styles.selectTitle} numberOfLines={1}>
                          {c.title}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </>
          )}

          <Text style={styles.label}>Loại yêu cầu *</Text>
          <View style={styles.typeRow}>
            {typeOptions.map((t) => {
              const active = values.requestType === t;
              return (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeBtn, active && styles.typeBtnActive]}
                  onPress={() => setField('requestType', t)}
                >
                  <Text style={[styles.typeText, active && styles.typeTextActive]}>
                    {REQUEST_TYPE_LABELS[t]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {values.requestType === 'RENEW' ? (
            <>
              <Text style={styles.label}>Ngày hết hạn đề xuất (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.input}
                placeholder="2028-12-31"
                value={values.proposedEndDate}
                onChangeText={(t) => setField('proposedEndDate', t)}
              />
            </>
          ) : null}

          <Text style={styles.label}>Lý do / Nội dung đề nghị *</Text>
          <TextInput
            style={[styles.input, { minHeight: 110, textAlignVertical: 'top' }]}
            placeholder="Nhập nội dung đề nghị gia hạn, điều chỉnh hoặc thanh lý..."
            multiline
            value={values.reason}
            onChangeText={(t) => setField('reason', t)}
          />

          <Text style={styles.autoSaveHint}>
            Tự động lưu nháp trên thiết bị theo tài khoản ({user?.email}).
          </Text>

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>
                {existingRequest ? 'Lưu cập nhật yêu cầu' : 'Gửi yêu cầu lên Admin'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 36 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  contractBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  contractLabel: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  contractCode: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  contractSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 },
  emptyHint: { fontSize: 13, color: COLORS.textMuted, marginBottom: 14 },
  listWrap: { gap: 8, marginBottom: 14 },
  selectRow: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    padding: 10,
    backgroundColor: COLORS.surfaceSubtle,
  },
  selectRowActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  selectCode: { fontSize: 12, fontWeight: '800', color: COLORS.text },
  selectTitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSubtle,
  },
  typeBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  typeText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  typeTextActive: { color: '#FFFFFF' },
  input: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.surfaceSubtle,
    marginBottom: 12,
  },
  autoSaveHint: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
