import React, { useState } from 'react';
import { View, TextInput, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/colors';

const Input = ({ label, icon, secureTextEntry, error, style, ...props }) => {
  const [secure, setSecure] = useState(secureTextEntry);
  return (
    <View style={[styles.container, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.row, error && styles.errorBorder]}>
        {icon ? <Ionicons name={icon} size={20} color={COLORS.textSecondary} style={styles.icon} /> : null}
        <TextInput
          style={styles.input}
          secureTextEntry={secure}
          placeholderTextColor={COLORS.textLight}
          {...props}
        />
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setSecure(!secure)} style={styles.eye}>
            <Ionicons name={secure ? 'eye-off' : 'eye'} size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, paddingHorizontal: 12 },
  errorBorder: { borderColor: COLORS.danger },
  icon: { marginRight: 8 },
  input: { flex: 1, fontSize: 15, color: COLORS.text, paddingVertical: 13 },
  eye: { padding: 4 },
  error: { color: COLORS.danger, fontSize: 12, marginTop: 4 },
});

export default Input;
