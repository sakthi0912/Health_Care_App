import React from 'react';
import { View, StyleSheet } from 'react-native';
import { C } from '../utils/colors';

const Card = ({ children, style, padded = true }) => (
  <View style={[styles.card, padded && styles.padded, style]}>{children}</View>
);
const styles = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 18, marginVertical: 6, elevation: 2, shadowColor: '#000', shadowOffset:{width:0,height:2}, shadowOpacity:0.07, shadowRadius:8, borderWidth:1, borderColor: C.border },
  padded: { padding: 16 },
});
export default Card;
