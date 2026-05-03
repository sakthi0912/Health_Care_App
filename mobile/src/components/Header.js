import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/colors';

const Header = ({ title, onBack, rightIcon, onRightPress, subtitle }) => (
  <View style={styles.container}>
    <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
    <View style={styles.row}>
      {onBack ? (
        <TouchableOpacity onPress={onBack} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
      ) : <View style={styles.iconBtn} />}
      <View style={styles.titleBox}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {rightIcon ? (
        <TouchableOpacity onPress={onRightPress} style={styles.iconBtn}>
          <Ionicons name={rightIcon} size={24} color="#fff" />
        </TouchableOpacity>
      ) : <View style={styles.iconBtn} />}
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { backgroundColor: COLORS.primary, paddingTop: 44, paddingBottom: 12, paddingHorizontal: 16, elevation: 4, shadowColor: '#000', shadowOffset:{width:0,height:2}, shadowOpacity:0.2, shadowRadius:4 },
  row: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 40, alignItems: 'center' },
  titleBox: { flex: 1, alignItems: 'center' },
  title: { color: '#fff', fontSize: 18, fontWeight: '700' },
  subtitle: { color: '#ffffff99', fontSize: 12, marginTop: 2 },
});

export default Header;
