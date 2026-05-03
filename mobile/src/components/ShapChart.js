import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../utils/colors';

const LABELS = {
  past_attendance: 'Past Attendance',
  age_factor:      'Age Factor',
  appointment_type:'Appointment Type',
  urgency_level:   'Urgency Level',
  day_of_week:     'Day of Week',
  lead_time_days:  'Lead Time (days)',
};

const ShapChart = ({ shapValues = {}, topFeature }) => {
  const maxAbs = Math.max(1, ...Object.values(shapValues).map(Math.abs));
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="analytics" size={16} color={C.purple} />
        <Text style={styles.title}>SHAP Feature Explanations</Text>
      </View>
      <Text style={styles.subtitle}>Why did the model give this score?</Text>
      {Object.entries(shapValues).map(([key, val]) => {
        const pct = Math.abs(val) / maxAbs;
        const isPos = val >= 0;
        return (
          <View key={key} style={styles.row}>
            <Text style={styles.label} numberOfLines={1}>{LABELS[key] || key}</Text>
            <View style={styles.barWrap}>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${Math.round(pct * 100)}%`, backgroundColor: isPos ? C.greenMid : C.redMid }]} />
              </View>
            </View>
            <Text style={[styles.val, { color: isPos ? C.greenMid : C.redMid }]}>
              {isPos ? '+' : ''}{val.toFixed(2)}
            </Text>
          </View>
        );
      })}
      {topFeature && (
        <View style={styles.topFeature}>
          <Ionicons name="star" size={12} color={C.amber} />
          <Text style={styles.topFeatureText}>Top driver: <Text style={{fontWeight:'800'}}>{LABELS[topFeature] || topFeature}</Text></Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { backgroundColor: C.purpleLight, borderRadius: 12, padding: 14, marginTop: 10 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  title: { fontSize: 13, fontWeight: '700', color: C.purple, marginLeft: 6 },
  subtitle: { fontSize: 11, color: C.textSoft, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  label: { width: 110, fontSize: 11, color: C.textMid, fontWeight: '500' },
  barWrap: { flex: 1, marginHorizontal: 8 },
  barTrack: { height: 8, backgroundColor: '#E2E8F0', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  val: { width: 38, fontSize: 11, fontWeight: '700', textAlign: 'right' },
  topFeature: { flexDirection: 'row', alignItems: 'center', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderColor: '#DDD8FF' },
  topFeatureText: { fontSize: 11, color: C.textMid, marginLeft: 6 },
});
export default ShapChart;
