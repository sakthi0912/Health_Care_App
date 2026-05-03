import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GradientHeader from '../../components/GradientHeader';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import Card from '../../components/Card';
import ShapChart from '../../components/ShapChart';
import RiskMeter from '../../components/RiskMeter';
import TriageBadge from '../../components/TriageBadge';
import { C } from '../../utils/colors';
import api from '../../utils/api';

const TYPES = ['Routine','Urgent','Specialist','Teleconsult'];
const URGENCIES = ['Routine','Urgent','Emergency'];
const DEPTS = ['General Medicine','Cardiology','Orthopedics','Neurology','Pediatrics','Gynecology','Dermatology','ENT','Ophthalmology','Psychiatry','Oncology'];
const TIMES = ['8:00 AM','9:00 AM','10:00 AM','11:00 AM','12:00 PM','2:00 PM','3:00 PM','4:00 PM','5:00 PM','6:00 PM'];

const BookAppointmentScreen = ({ navigation }) => {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ doctorName:'', department:'General Medicine', hospital:'', appointmentDate:'', timeSlot:'10:00 AM', appointmentType:'Routine', urgency:'Routine', chiefComplaint:'', symptoms:'', notes:'' });
  const [aiData, setAiData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const runAnalysis = async () => {
    if (!form.doctorName.trim()) { Alert.alert('Required', 'Doctor name is required'); return; }
    if (!form.appointmentDate.trim()) { Alert.alert('Required', 'Appointment date is required'); return; }
    setLoading(true);
    try {
      const data = await api.post('/ai/analyze-appointment', {
        symptoms: form.symptoms, appointmentType: form.appointmentType,
        urgency: form.urgency, appointmentDate: new Date(form.appointmentDate).toISOString(),
      });
      setAiData(data);
      setStep(2);
    } catch (err) { Alert.alert('Analysis Error', err.message); }
    finally { setLoading(false); }
  };

  const confirmBooking = async () => {
    setBooking(true);
    try {
      await api.post('/appointments', {
        ...form,
        appointmentDate: new Date(form.appointmentDate).toISOString(),
      });
      Alert.alert('✅ Appointment Booked!', `Dr. ${form.doctorName} on ${form.appointmentDate} at ${form.timeSlot}`, [
        { text: 'View My Appointments', onPress: () => { navigation.replace('MyAppointments'); } }
      ]);
    } catch (err) { Alert.alert('Booking Failed', err.message); }
    finally { setBooking(false); }
  };

  const ChipRow = ({ options, value, onSelect, scrollable }) => {
    const content = options.map(o => (
      <TouchableOpacity key={o} style={[styles.chip, value===o && styles.chipOn]} onPress={() => onSelect(o)}>
        <Text style={[styles.chipTxt, value===o && styles.chipTxtOn]}>{o}</Text>
      </TouchableOpacity>
    ));
    if (scrollable) {
      const { ScrollView: SV } = require('react-native');
      return <SV horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:14}}><View style={{flexDirection:'row', gap:8, paddingRight:8}}>{content}</View></SV>;
    }
    return <View style={styles.chipWrap}>{content}</View>;
  };

  return (
    <View style={{ flex:1, backgroundColor:C.bg }}>
      <GradientHeader title="Book Appointment" subtitle={step===1?'Fill details':'AI Analysis'} onBack={() => step===1 ? navigation.goBack() : setStep(1)} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {step === 1 && (
          <>
            <Card>
              <Text style={styles.cardTitle}>Appointment Details</Text>
              <FormInput label="Doctor Name *" icon="person-outline" placeholder="e.g. Dr. Arjun Sharma" value={form.doctorName} onChangeText={v=>set('doctorName',v)} />
              <FormInput label="Hospital / Clinic" icon="business-outline" placeholder="Apollo Hospital, Chennai" value={form.hospital} onChangeText={v=>set('hospital',v)} />
              <FormInput label="Date (YYYY-MM-DD) *" icon="calendar-outline" placeholder={new Date(Date.now()+86400000).toISOString().split('T')[0]} value={form.appointmentDate} onChangeText={v=>set('appointmentDate',v)} />

              <Text style={styles.fieldLabel}>Time Slot</Text>
              <ChipRow options={TIMES} value={form.timeSlot} onSelect={v=>set('timeSlot',v)} scrollable />

              <Text style={styles.fieldLabel}>Department</Text>
              <ChipRow options={DEPTS} value={form.department} onSelect={v=>set('department',v)} scrollable />
            </Card>

            <Card>
              <Text style={styles.cardTitle}>Clinical Information</Text>
              <Text style={styles.fieldLabel}>Appointment Type</Text>
              <ChipRow options={TYPES} value={form.appointmentType} onSelect={v=>set('appointmentType',v)} />
              <Text style={styles.fieldLabel}>Urgency Level</Text>
              <ChipRow options={URGENCIES} value={form.urgency} onSelect={v=>set('urgency',v)} />
              <FormInput label="Chief Complaint" icon="document-text-outline" placeholder="Main reason for visit" value={form.chiefComplaint} onChangeText={v=>set('chiefComplaint',v)} />
              <FormInput label="Symptoms (for AI Triage)" icon="medkit-outline" placeholder="Describe symptoms in detail for AI analysis..." value={form.symptoms} onChangeText={v=>set('symptoms',v)} multiline />
              <FormInput label="Additional Notes" icon="create-outline" placeholder="Any other information..." value={form.notes} onChangeText={v=>set('notes',v)} multiline />
            </Card>

            <PrimaryButton title="Analyse with AI & Continue →" onPress={runAnalysis} loading={loading} style={{marginTop:8}} />
          </>
        )}

        {step === 2 && aiData && (
          <>
            {/* AI Prediction */}
            <Card>
              <View style={styles.aiHeader}>
                <Ionicons name="analytics" size={20} color={C.purple} />
                <Text style={styles.aiTitle}>No-Show Prediction</Text>
                <Text style={styles.modelTag}>RF-v2.1 · 85% accurate</Text>
              </View>
              <RiskMeter
                reliabilityScore={aiData.prediction?.reliabilityScore || 0}
                noShowRisk={aiData.prediction?.noShowRisk || 0}
                riskCategory={aiData.prediction?.riskCategory || 'low'}
              />
              {aiData.prediction?.isFlagged && (
                <View style={styles.flagBanner}>
                  <Ionicons name="warning" size={16} color={C.amberMid} />
                  <Text style={styles.flagText}>{aiData.prediction.recommendation}</Text>
                </View>
              )}
              {!aiData.prediction?.isFlagged && (
                <View style={styles.okBanner}>
                  <Ionicons name="checkmark-circle" size={16} color={C.greenMid} />
                  <Text style={styles.okText}>{aiData.prediction?.recommendation}</Text>
                </View>
              )}
              <ShapChart shapValues={aiData.prediction?.shapValues || {}} />
            </Card>

            {/* NLP Triage */}
            {aiData.triage && (
              <Card>
                <View style={styles.aiHeader}>
                  <Ionicons name="medkit" size={20} color={C.red} />
                  <Text style={styles.aiTitle}>NLP Clinical Triage</Text>
                </View>
                <View style={styles.triageRow}>
                  <TriageBadge code={aiData.triage.triageCode} label={aiData.triage.label} large />
                  <View style={styles.triageMeta}>
                    <Text style={styles.triageScore}>Severity: {aiData.triage.severity}/100</Text>
                    <Text style={styles.triageQueue}>Queue Priority: #{aiData.triage.queuePriority}</Text>
                  </View>
                </View>
                {aiData.triage.keywords?.length > 0 && (
                  <View style={styles.kwWrap}>
                    <Text style={styles.kwLabel}>Detected Keywords:</Text>
                    <View style={styles.kwChips}>
                      {aiData.triage.keywords.map(k => (
                        <View key={k} style={styles.kwChip}><Text style={styles.kwText}>{k}</Text></View>
                      ))}
                    </View>
                  </View>
                )}
                {aiData.triage.requiresImmediateAttention && (
                  <View style={styles.urgentNotice}>
                    <Ionicons name="alert-circle" size={16} color={C.red} />
                    <Text style={styles.urgentText}>Immediate medical attention may be required. Consider visiting emergency first.</Text>
                  </View>
                )}
              </Card>
            )}

            {/* Summary */}
            <Card>
              <Text style={styles.cardTitle}>Booking Summary</Text>
              {[['Doctor', `Dr. ${form.doctorName}`], ['Department', form.department], ['Date', form.appointmentDate], ['Time', form.timeSlot], ['Type', form.appointmentType]].map(([l,v]) => (
                <View key={l} style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{l}</Text>
                  <Text style={styles.summaryVal}>{v}</Text>
                </View>
              ))}
            </Card>

            <PrimaryButton title="Confirm Booking" onPress={confirmBooking} loading={booking} style={{marginTop:8}} />
            <PrimaryButton title="Back & Edit" onPress={() => setStep(1)} variant="outline" style={{marginTop:8}} />
          </>
        )}
        <View style={{height:30}} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  content: { padding:14, paddingBottom:40 },
  cardTitle: { fontSize:16, fontWeight:'800', color:C.text, marginBottom:14 },
  fieldLabel: { fontSize:13, fontWeight:'700', color:C.textMid, marginBottom:8, marginTop:4 },
  chipWrap: { flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:14 },
  chip: { paddingHorizontal:14, paddingVertical:8, borderRadius:20, borderWidth:1.5, borderColor:C.border, backgroundColor:C.bg },
  chipOn: { backgroundColor:C.primaryMid, borderColor:C.primaryMid },
  chipTxt: { fontSize:13, fontWeight:'600', color:C.textMid },
  chipTxtOn: { color:'#fff' },
  aiHeader: { flexDirection:'row', alignItems:'center', marginBottom:14, gap:8 },
  aiTitle: { fontSize:15, fontWeight:'800', color:C.text, flex:1 },
  modelTag: { fontSize:10, color:C.textSoft, backgroundColor:C.bg, paddingHorizontal:6, paddingVertical:3, borderRadius:6 },
  flagBanner: { flexDirection:'row', alignItems:'flex-start', backgroundColor:C.amberLight, borderRadius:10, padding:12, marginTop:12, gap:8 },
  flagText: { flex:1, fontSize:12, color:C.amber, lineHeight:18 },
  okBanner: { flexDirection:'row', alignItems:'center', backgroundColor:C.greenLight, borderRadius:10, padding:10, marginTop:12, gap:8 },
  okText: { flex:1, fontSize:12, color:C.green, lineHeight:18 },
  triageRow: { flexDirection:'row', alignItems:'center', gap:14, marginBottom:12 },
  triageMeta: { flex:1 },
  triageScore: { fontSize:14, fontWeight:'700', color:C.text },
  triageQueue: { fontSize:12, color:C.textSoft, marginTop:2 },
  kwWrap: { marginTop:4 },
  kwLabel: { fontSize:12, fontWeight:'700', color:C.textMid, marginBottom:6 },
  kwChips: { flexDirection:'row', flexWrap:'wrap', gap:6 },
  kwChip: { backgroundColor:C.redLight, paddingHorizontal:8, paddingVertical:4, borderRadius:8 },
  kwText: { fontSize:11, color:C.red, fontWeight:'600' },
  urgentNotice: { flexDirection:'row', backgroundColor:C.redLight, borderRadius:10, padding:10, marginTop:10, gap:8 },
  urgentText: { flex:1, fontSize:12, color:C.red, lineHeight:18 },
  summaryRow: { flexDirection:'row', justifyContent:'space-between', paddingVertical:8, borderBottomWidth:1, borderColor:C.border },
  summaryLabel: { fontSize:13, color:C.textSoft },
  summaryVal: { fontSize:13, fontWeight:'700', color:C.text },
});
export default BookAppointmentScreen;
