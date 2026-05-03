import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const Badge = ({ label, color = '#0B3D91', size = 'sm' }) => (
  <View style={[styles.badge, { backgroundColor: color + '1E' }, size === 'lg' && styles.lg]}>
    <Text style={[styles.text, { color }, size === 'lg' && styles.textLg]}>{label}</Text>
  </View>
);
const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  lg: { paddingHorizontal: 14, paddingVertical: 6 },
  text: { fontSize: 11, fontWeight: '700' },
  textLg: { fontSize: 13 },
});
export default Badge;
