import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS } from '../utils/colors';

const Button = ({ title, onPress, loading, disabled, variant='primary', style, textStyle, icon }) => {
  const bg = variant === 'primary' ? COLORS.primary : variant === 'danger' ? COLORS.danger : variant === 'success' ? COLORS.success : variant === 'outline' ? 'transparent' : COLORS.primary;
  const border = variant === 'outline' ? { borderWidth: 1.5, borderColor: COLORS.primary } : {};
  const txtColor = variant === 'outline' ? COLORS.primary : '#fff';
  return (
    <TouchableOpacity
      style={[styles.btn, { backgroundColor: bg }, border, (disabled || loading) && styles.disabled, style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={[styles.text, { color: txtColor }, textStyle]}>{title}</Text>}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn: { borderRadius: 12, paddingVertical: 14, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  text: { fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});

export default Button;
