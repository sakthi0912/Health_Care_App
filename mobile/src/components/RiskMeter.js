import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { C, RISK_COLORS } from '../utils/colors';

const RiskMeter = ({ reliabilityScore = 0, noShowRisk = 0, riskCategory = 'low' }) => {
  const color = RISK_COLORS[riskCategory] || C.greenMid;
  const CATEGORIES = { low: 'Low Risk', medium: 'Moderate Risk', high: 'High Risk', critical: 'Critical Risk' };
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.scoreBox}>
          <Text style={[styles.scoreNum, { color: C.primaryMid }]}>{reliabilityScore}%</Text>
          <Text style={styles.scoreLabel}>Reliability</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.scoreBox}>
          <Text style={[styles.scoreNum, { color }]}>{noShowRisk}%</Text>
          <Text style={styles.scoreLabel}>No-Show Risk</Text>
        </View>
      </View>
      <View style={styles.barBg}>
        <View style={[styles.barFill, { width: `${reliabilityScore}%`, backgroundColor: color }]} />
      </View>
      <View style={[styles.categoryBadge, { backgroundColor: color + '20' }]}>
        <Text style={[styles.categoryText, { color }]}>{CATEGORIES[riskCategory] || 'Low Risk'}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { backgroundColor: C.bg, borderRadius: 12, padding: 14 },
  row: { flexDirection: 'row', marginBottom: 12 },
  scoreBox: { flex: 1, alignItems: 'center' },
  scoreNum: { fontSize: 30, fontWeight: '900' },
  scoreLabel: { fontSize: 12, color: C.textSoft, marginTop: 2, fontWeight: '500' },
  divider: { width: 1, backgroundColor: C.border },
  barBg: { height: 10, backgroundColor: C.border, borderRadius: 5, overflow: 'hidden', marginBottom: 10 },
  barFill: { height: '100%', borderRadius: 5 },
  categoryBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, alignSelf: 'center' },
  categoryText: { fontSize: 12, fontWeight: '700' },
});
export default RiskMeter;
