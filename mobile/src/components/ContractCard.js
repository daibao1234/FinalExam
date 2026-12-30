import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AvatarInitials from './AvatarInitials';
import StatusBadge from './StatusBadge';
import { COLORS, formatDate, formatVND } from '../theme/tokens';

export default function ContractCard({ contract, favorite, onToggleFavorite, onPress }) {
  const companyName = contract.partnerId?.companyName || 'Đối tác';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.topRow}>
        <View style={styles.codeWrap}>
          <Text style={styles.code}>{contract.contractCode}</Text>
          <View style={styles.versionPill}>
            <Text style={styles.versionText}>v{contract.version || 1}</Text>
          </View>
        </View>
        <View style={styles.rightTop}>
          <StatusBadge status={contract.status} />
          {onToggleFavorite ? (
            <TouchableOpacity
              onPress={onToggleFavorite}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.heartBtn}
            >
              <Ionicons
                name={favorite ? 'bookmark' : 'bookmark-outline'}
                size={20}
                color={favorite ? COLORS.warning : COLORS.textSoft}
              />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {contract.title}
      </Text>

      <View style={styles.partnerRow}>
        <AvatarInitials name={companyName} size={28} />
        <Text style={styles.partnerName} numberOfLines={1}>
          {companyName}
        </Text>
      </View>

      <View style={styles.footer}>
        <View>
          <Text style={styles.metaLabel}>Giá trị</Text>
          <Text style={styles.metaValue}>{formatVND(contract.value)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.metaLabel}>Hết hạn</Text>
          <Text style={styles.metaValue}>{formatDate(contract.endDate)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  codeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  code: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  versionPill: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  versionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#3730A3',
  },
  rightTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heartBtn: {
    padding: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
    lineHeight: 21,
  },
  partnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  partnerName: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  metaLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
});
