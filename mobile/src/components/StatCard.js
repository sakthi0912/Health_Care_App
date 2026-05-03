import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/colors';

const StatCard = ({ icon, label, value, color = COLORS.primary }) => (
  <View style={[styles.card, { borderLeftColor: color }]}>
    <View style={[styles.iconBox, { backgroundColor: color+'18' }]}>
      <Ionicons name={icon} size={22} color={color} />
    </View>
    <View style={styles.info}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: { backgroundColor:'#fff', borderRadius:12, padding:14, flexDirection:'row', alignItems:'center', flex:1, margin:4, borderLeftWidth:4, elevation:2, shadowColor:'#000', shadowOffset:{width:0,height:1}, shadowOpacity:0.06, shadowRadius:4 },
  iconBox: { width:42, height:42, borderRadius:21, justifyContent:'center', alignItems:'center', marginRight:12 },
  info: { flex:1 },
  value: { fontSize:22, fontWeight:'800', color:COLORS.text },
  label: { fontSize:11, color:COLORS.textSecondary, marginTop:2, fontWeight:'500' },
});

export default StatCard;
