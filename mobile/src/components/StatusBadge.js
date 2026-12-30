import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { STATUS_META } from '../theme/tokens';

export default function StatusBadge({ status, labelOverride }) {
  const meta = STATUS_META[status] || {
    label: status || '—',
    bg: '#F1F5F9',
    color: '#475569',
  };

  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }]}>
      <Text style={[styles.text, { color: meta.color }]} numberOfLines={1}>
        {labelOverride || meta.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
});
