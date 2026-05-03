import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TRIAGE_COLORS } from '../utils/colors';

const ICONS = { RED:'🔴', ORANGE:'🟠', YELLOW:'🟡', GREEN:'🟢', BLUE:'🔵' };

const TriageBadge = ({ code, label, large }) => {
  const color = TRIAGE_COLORS[code] || '#64748B';
  return (
    <View style={[styles.badge, { backgroundColor: color + '18', borderColor: color }, large && styles.large]}>
      <Text style={styles.icon}>{ICONS[code] || '⚪'}</Text>
      <View>
        <Text style={[styles.code, { color }, large && styles.codeLg]}>{code}</Text>
        {large && label ? <Text style={[styles.label, { color }]} numberOfLines={2}>{label}</Text> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: { flexDirection:'row', alignItems:'center', paddingHorizontal:8, paddingVertical:4, borderRadius:8, borderWidth:1, alignSelf:'flex-start', gap:4 },
  large: { paddingHorizontal:12, paddingVertical:8, borderRadius:12 },
  icon: { fontSize:12 },
  code: { fontSize:11, fontWeight:'800' },
  codeLg: { fontSize:13 },
  label: { fontSize:10, fontWeight:'500', marginTop:2, maxWidth:180 },
});
export default TriageBadge;
