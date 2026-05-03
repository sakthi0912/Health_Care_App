import React, { useState } from 'react';
import { View, TextInput, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../utils/colors';

const FormInput = ({ label, icon, secureTextEntry, error, containerStyle, multiline, ...props }) => {
  const [secure, setSecure] = useState(secureTextEntry);
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.row, focused && styles.focused, error && styles.errBorder, multiline && styles.multiRow]}>
        {icon ? <Ionicons name={icon} size={18} color={focused ? C.primaryMid : C.textSoft} style={styles.icon} /> : null}
        <TextInput
          style={[styles.input, multiline && styles.multiInput]}
          secureTextEntry={secure}
          placeholderTextColor={C.textSoft}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
          textAlignVertical={multiline ? 'top' : 'center'}
          {...props}
        />
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setSecure(!secure)}>
            <Ionicons name={secure ? 'eye-off-outline' : 'eye-outline'} size={18} color={C.textSoft} />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.err}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: C.textMid, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bg, borderRadius: 12, borderWidth: 1.5, borderColor: C.border, paddingHorizontal: 12, minHeight: 50 },
  multiRow: { alignItems: 'flex-start', paddingTop: 12, paddingBottom: 12 },
  focused: { borderColor: C.primaryMid, backgroundColor: C.primaryBg },
  errBorder: { borderColor: C.red },
  icon: { marginRight: 8 },
  input: { flex: 1, fontSize: 15, color: C.text, paddingVertical: 0 },
  multiInput: { paddingTop: 0, minHeight: 70 },
  err: { color: C.red, fontSize: 12, marginTop: 4 },
});
export default FormInput;
