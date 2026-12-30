import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/tokens';

export default function DraftBanner({ onClear }) {
  return (
    <View style={styles.banner}>
      <View style={styles.row}>
        <Ionicons name="save-outline" size={18} color="#92400E" />
        <Text style={styles.text}>
          Đã khôi phục nội dung nháp tạm trên thiết bị của tài khoản này.
        </Text>
      </View>
      <TouchableOpacity style={styles.btn} onPress={onClear}>
        <Text style={styles.btnText}>Xóa nháp tạm</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  text: {
    flex: 1,
    fontSize: 12,
    color: '#92400E',
    fontWeight: '500',
    lineHeight: 18,
  },
  btn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#D97706',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#FFFFFF',
  },
  btnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
});
