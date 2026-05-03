import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const GradientHeader = ({ title, subtitle, colors = ['#0B3D91','#1557C0'], onBack, rightIcon, onRightPress }) => (
  <LinearGradient colors={colors} style={styles.container}>
    <StatusBar barStyle="light-content" backgroundColor={colors[0]} />
    <View style={styles.row}>
      {onBack ? (
        <TouchableOpacity onPress={onBack} style={styles.iconBtn} hitSlop={{top:10,bottom:10,left:10,right:10}}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
      ) : <View style={styles.iconBtn} />}
      <View style={styles.center}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {rightIcon ? (
        <TouchableOpacity onPress={onRightPress} style={styles.iconBtn} hitSlop={{top:10,bottom:10,left:10,right:10}}>
          <Ionicons name={rightIcon} size={24} color="#fff" />
        </TouchableOpacity>
      ) : <View style={styles.iconBtn} />}
    </View>
  </LinearGradient>
);

const styles = StyleSheet.create({
  container: { paddingTop: 48, paddingBottom: 14, paddingHorizontal: 12, elevation: 6, shadowColor: '#000', shadowOffset:{width:0,height:3}, shadowOpacity:0.25, shadowRadius:6 },
  row: { flexDirection:'row', alignItems:'center' },
  iconBtn: { width:40, alignItems:'center' },
  center: { flex:1, alignItems:'center' },
  title: { color:'#fff', fontSize:18, fontWeight:'700', letterSpacing:0.3 },
  subtitle: { color:'rgba(255,255,255,0.75)', fontSize:12, marginTop:2 },
});

export default GradientHeader;
