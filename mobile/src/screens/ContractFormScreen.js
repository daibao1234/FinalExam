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
import {
  createContractApi,
  listPartnersApi,
  updateContractApi,
} from '../services/contractService';
import DraftBanner from '../components/DraftBanner';
import LoadingView from '../components/LoadingView';
import { COLORS, toInputDate } from '../theme/tokens';

export default function ContractFormScreen({ route, navigation }) {
  const editingContract = route.params?.contract || null;
  const { user } = useAuth();
  const scope = editingContract ? `contract:${editingContract._id}` : 'contract:new';

  const initialValues = {
    contractCode: editingContract?.contractCode || '',
    partnerId: editingContract?.partnerId?._id || editingContract?.partnerId || '',
    title: editingContract?.title || '',
    value: editingContract?.value !== undefined ? String(editingContract.value) : '',
    startDate: editingContract ? toInputDate(editingContract.startDate) : '2026-12-30',
    endDate: editingContract ? toInputDate(editingContract.endDate) : '2027-12-30',
    termsSummary: editingContract?.termsSummary || '',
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
    meaningfulKeys: ['contractCode', 'title', 'value', 'termsSummary'],
  });

  const [partners, setPartners] = useState([]);
  const [loadingPartners, setLoadingPartners] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      title: editingContract ? `Sửa nháp ${editingContract.contractCode}` : 'Soạn hợp đồng (DRAFT)',
    });
  }, [navigation, editingContract]);

  useEffect(() => {
    (async () => {
      try {
        const list = await listPartnersApi();
        setPartners(list || []);
        if (!values.partnerId && list?.length > 0) {
          setField('partnerId', list[0]._id);
        }
      } catch (err) {
        Alert.alert('Lỗi', err?.message || 'Không tải được danh sách đối tác.');
      } finally {
        setLoadingPartners(false);
      }
    })();
  }, []);

  const handleSave = async () => {
    if (submitting) return;
    if (!values.contractCode.trim() || !values.title.trim() || !values.partnerId) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập mã hợp đồng, tiêu đề và chọn đối tác.');
      return;
    }
    const numVal = Number(values.value);
    if (Number.isNaN(numVal) || numVal < 0) {
      Alert.alert('Giá trị không hợp lệ', 'Vui lòng nhập giá trị hợp đồng >= 0.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        contractCode: values.contractCode.trim().toUpperCase(),
        partnerId: values.partnerId,
        title: values.title.trim(),
        value: numVal,
        startDate: values.startDate.trim(),
        endDate: values.endDate.trim(),
        termsSummary: values.termsSummary.trim(),
      };

      if (editingContract) {
        await updateContractApi(editingContract._id, payload);
      } else {
        await createContractApi(payload);
      }

      await discardDraft();
      Alert.alert(
        'Thành công',
        editingContract ? 'Đã cập nhật bản nháp hợp đồng.' : 'Đã tạo bản nháp hợp đồng mới.'
      );
      navigation.goBack();
    } catch (err) {
      Alert.alert('Lỗi', err?.message || 'Không thể lưu hợp đồng.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingPartners) {
    return <LoadingView message="Đang tải danh sách đối tác..." />;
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
          <Text style={styles.label}>Mã hợp đồng *</Text>
          <TextInput
            style={styles.input}
            placeholder="HD-2026-005"
            autoCapitalize="characters"
            value={values.contractCode}
            onChangeText={(t) => setField('contractCode', t)}
          />

          <Text style={styles.label}>Đối tác phụ trách *</Text>
          <View style={styles.partnerChips}>
            {partners.map((p) => {
              const selected = values.partnerId === p._id;
              return (
                <TouchableOpacity
                  key={p._id}
                  style={[styles.partnerChip, selected && styles.partnerChipActive]}
                  onPress={() => setField('partnerId', p._id)}
                >
                  <Text style={[styles.partnerChipText, selected && { color: COLORS.primary }]}>
                    {p.companyName}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Tiêu đề hợp đồng *</Text>
          <TextInput
            style={styles.input}
            placeholder="Hợp đồng cung cấp dịch vụ..."
            value={values.title}
            onChangeText={(t) => setField('title', t)}
          />

          <Text style={styles.label}>Giá trị hợp đồng (VNĐ) *</Text>
          <TextInput
            style={styles.input}
            placeholder="150000000"
            keyboardType="numeric"
            value={values.value}
            onChangeText={(t) => setField('value', t)}
          />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Ngày bắt đầu (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.input}
                placeholder="2026-12-30"
                value={values.startDate}
                onChangeText={(t) => setField('startDate', t)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Ngày hết hạn (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.input}
                placeholder="2027-12-30"
                value={values.endDate}
                onChangeText={(t) => setField('endDate', t)}
              />
            </View>
          </View>

          <Text style={styles.label}>Tóm tắt điều khoản</Text>
          <TextInput
            style={[styles.input, { minHeight: 96, textAlignVertical: 'top' }]}
            placeholder="Phạm vi, SLA, thanh toán..."
            multiline
            value={values.termsSummary}
            onChangeText={(t) => setField('termsSummary', t)}
          />

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
            onPress={handleSave}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>
                {editingContract ? 'Lưu cập nhật bản nháp' : 'Lưu bản nháp (DRAFT)'}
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
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.surfaceSubtle,
    marginBottom: 14,
  },
  row: { flexDirection: 'row', gap: 10 },
  partnerChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  partnerChip: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.surfaceSubtle,
  },
  partnerChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  partnerChipText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
