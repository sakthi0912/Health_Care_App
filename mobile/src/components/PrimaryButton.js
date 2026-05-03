import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../utils/colors';

const PrimaryButton = ({ title, onPress, loading, disabled, icon, variant='primary', style }) => {
  const configs = {
    primary:  { colors: [C.primary, C.primaryMid], text: '#fff' },
    danger:   { colors: [C.red, C.redMid],         text: '#fff' },
    success:  { colors: [C.green, C.greenMid],     text: '#fff' },
    outline:  { colors: null,                       text: C.primary },
  };
  const cfg = configs[variant] || configs.primary;

  if (variant === 'outline') {
    return (
      <TouchableOpacity onPress={onPress} disabled={disabled||loading} style={[styles.outline, style]} activeOpacity={0.8}>
        {loading ? <ActivityIndicator color={C.primary} size="small" />
          : <Text style={[styles.text, {color: C.primary}]}>{title}</Text>}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity onPress={onPress} disabled={disabled||loading} style={[styles.wrapper, style]} activeOpacity={0.85}>
      <LinearGradient colors={cfg.colors} start={{x:0,y:0}} end={{x:1,y:0}} style={[styles.gradient, (disabled||loading) && styles.disabled]}>
        {loading ? <ActivityIndicator color="#fff" size="small" />
          : <Text style={[styles.text, {color: cfg.text}]}>{title}</Text>}
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  wrapper: { borderRadius: 14 },
  gradient: { paddingVertical: 15, paddingHorizontal: 24, alignItems: 'center', borderRadius: 14 },
  outline: { borderRadius: 14, borderWidth: 1.5, borderColor: C.primary, paddingVertical: 14, alignItems: 'center' },
  text: { fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
  disabled: { opacity: 0.55 },
});
export default PrimaryButton;
