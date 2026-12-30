import React, { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/AuthContext';
import { getDashboardSummaryApi } from '../services/authService';
import { API_BASE_URL } from '../config/env';
import AvatarInitials from '../components/AvatarInitials';
import { COLORS } from '../theme/tokens';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [kpis, setKpis] = useState(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getDashboardSummaryApi()
        .then((summary) => {
          if (active) setKpis(summary?.kpis || null);
        })
        .catch(() => {
          // Không chặn màn hình Profile khi mất mạng
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const handleLogout = () => {
    Alert.alert(
      'Đăng xuất',
      'Token đăng nhập sẽ bị xóa khỏi SecureStore. Bản nháp form và danh sách theo dõi vẫn được giữ riêng cho tài khoản này.',
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Đăng xuất', style: 'destructive', onPress: logout },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profileCard}>
        <AvatarInitials name={user?.name || 'User'} size={72} />
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.rolePill}>
          <Text style={styles.roleText}>{user?.role}</Text>
        </View>
      </View>

      {kpis ? (
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiVal}>{kpis.totalContracts}</Text>
            <Text style={styles.kpiLbl}>Hợp đồng</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: COLORS.warning }]}>
              {kpis.pendingRequests}
            </Text>
            <Text style={styles.kpiLbl}>Yêu cầu chờ</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: COLORS.orange }]}>
              {kpis.expiringSoonContracts}
            </Text>
            <Text style={styles.kpiLbl}>Sắp hết hạn</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.success} />
          <Text style={styles.infoText}>Phiên đăng nhập lưu an toàn bằng Expo SecureStore</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="save-outline" size={20} color={COLORS.primary} />
          <Text style={styles.infoText}>
            Nháp form & theo dõi lưu cục bộ tách biệt theo từng tài khoản (AsyncStorage)
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="globe-outline" size={20} color={COLORS.textMuted} />
          <Text style={styles.infoText}>Server API: {API_BASE_URL}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
        <Text style={styles.logoutText}>Đăng xuất</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 36 },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  name: { fontSize: 19, fontWeight: '800', color: COLORS.text, marginTop: 12 },
  email: { fontSize: 13, color: COLORS.textMuted, marginTop: 4 },
  rolePill: {
    marginTop: 10,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  roleText: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  kpiRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kpiVal: { fontSize: 22, fontWeight: '800', color: COLORS.primary },
  kpiLbl: { fontSize: 11, color: COLORS.textMuted, marginTop: 3, fontWeight: '600' },
  infoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
    marginBottom: 18,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoText: { flex: 1, fontSize: 13, color: '#334155', lineHeight: 19 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.danger,
    paddingVertical: 13,
    borderRadius: 10,
  },
  logoutText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
