import React, { useState, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import GradientHeader from '../../components/GradientHeader';
import Card from '../../components/Card';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import { C } from '../../utils/colors';
import api from '../../utils/api';

const LANGS = [{ code:'en', label:'English', native:'English', flag:'🇬🇧' }, { code:'ta', label:'Tamil', native:'தமிழ்', flag:'🇮🇳' }];

// NLP Extraction engine (client-side)
const extractFromText = (text) => {
  const t = text.toLowerCase();
  // Doctor name
  const drM = text.match(/(?:doctor|dr\.?\s+)([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
  const doctor = drM ? drM[1].trim() : '';
  // Date
  let date = '';
  if (/tomorrow/i.test(t)) { const d=new Date(); d.setDate(d.getDate()+1); date=d.toISOString().split('T')[0]; }
  else if (/today/i.test(t)) { date=new Date().toISOString().split('T')[0]; }
  else if (/next\s+monday/i.test(t)) { const d=new Date(); d.setDate(d.getDate()+((8-d.getDay())%7||7)); date=d.toISOString().split('T')[0]; }
  else if (/next\s+week/i.test(t)) { const d=new Date(); d.setDate(d.getDate()+7); date=d.toISOString().split('T')[0]; }
  const dateM = text.match(/(\d{4}-\d{2}-\d{2})/);
  if (dateM) date = dateM[1];
  // Reason
  const reasons = ['chest pain','fever','cough','headache','back pain','diabetes','blood pressure','knee pain','skin rash','eye pain','stomach pain','pregnancy','delivery','follow up','check up','vaccination','injury'];
  const reason = reasons.find(r => t.includes(r)) || '';
  // Time
  const timeM = text.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm))/i);
  const time = timeM ? timeM[1].toUpperCase() : '10:00 AM';
  return { doctor, date, reason: reason.charAt(0).toUpperCase() + reason.slice(1), time };
};

const VoiceBookingScreen = ({ navigation }) => {
  const [lang, setLang] = useState('en');
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [extracted, setExtracted] = useState(null);
  const [form, setForm] = useState({ doctorName:'', appointmentDate:'', reason:'', timeSlot:'10:00 AM' });
  const [loading, setLoading] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseLoop = useRef(null);

  const startPulse = () => {
    pulseLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue:1.4, duration:700, easing:Easing.inOut(Easing.ease), useNativeDriver:true }),
        Animated.timing(pulseAnim, { toValue:1, duration:700, easing:Easing.inOut(Easing.ease), useNativeDriver:true }),
      ])
    );
    pulseLoop.current.start();
    Animated.loop(Animated.timing(rotateAnim, { toValue:1, duration:3000, easing:Easing.linear, useNativeDriver:true })).start();
  };
  const stopPulse = () => { pulseLoop.current?.stop(); pulseAnim.setValue(1); };

  const simulateVoiceCapture = () => {
    setRecording(true); setTranscript(''); setExtracted(null);
    startPulse();

    // Simulated multi-language demo transcripts
    const demos = {
      en: "I want to book an appointment with Doctor Sharma tomorrow morning at 10 AM for chest pain and fever",
      ta: "நான் நாளை காலை Doctor Kumar இடம் appointment வேண்டும், chest pain and fever இருக்கிறது",
    };

    setTimeout(() => {
      const text = demos[lang];
      stopPulse(); setRecording(false);
      const raw = lang === 'ta' ? "Doctor Kumar appointment tomorrow chest pain fever" : text;
      setTranscript(text);
      const info = extractFromText(raw);
      setExtracted(info);
      setForm({ doctorName: info.doctor, appointmentDate: info.date, reason: info.reason, timeSlot: info.time });
      Speech.speak(
        lang === 'ta'
          ? `Extracted: Doctor ${info.doctor || 'not found'}, Date ${info.date || 'not found'}, Reason ${info.reason || 'General'}`
          : `Got it. Doctor ${info.doctor || 'not found'}, on ${info.date || 'date not detected'}, for ${info.reason || 'general consultation'}`,
        { language: 'en-US', rate: 0.9 }
      );
    }, 3500);
  };

  const confirmBooking = async () => {
    if (!form.doctorName || !form.appointmentDate) {
      Alert.alert('Incomplete', 'Please ensure doctor name and date are filled'); return;
    }
    setLoading(true);
    try {
      const aiData = await api.post('/ai/analyze-appointment', {
        symptoms: form.reason, appointmentType: 'Routine', urgency: 'Routine',
        appointmentDate: new Date(form.appointmentDate).toISOString()
      });
      await api.post('/appointments', {
        doctorName: form.doctorName, appointmentDate: new Date(form.appointmentDate).toISOString(),
        timeSlot: form.timeSlot, chiefComplaint: form.reason, department: 'General Medicine',
        appointmentType: 'Routine', urgency: 'Routine', hospital: '',
        bookedViaVoice: true, voiceLanguage: lang,
      });
      Alert.alert('✅ Booked!', `Voice appointment confirmed with Dr. ${form.doctorName}`, [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) { Alert.alert('Booking Failed', err.message); }
    finally { setLoading(false); }
  };

  const spin = rotateAnim.interpolate({ inputRange:[0,1], outputRange:['0deg','360deg'] });

  return (
    <View style={{ flex:1, backgroundColor:C.bg }}>
      <GradientHeader title="Voice Appointment" subtitle="Speak to book" onBack={() => navigation.goBack()} colors={['#5B21B6','#7C3AED']} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        {/* Language */}
        <Card>
          <Text style={styles.cardTitle}>Select Language</Text>
          <View style={styles.langRow}>
            {LANGS.map(l => (
              <TouchableOpacity key={l.code} style={[styles.langCard, lang===l.code && styles.langActive]} onPress={() => setLang(l.code)}>
                <Text style={styles.flag}>{l.flag}</Text>
                <Text style={[styles.langLabel, lang===l.code && {color:C.purple}]}>{l.label}</Text>
                <Text style={styles.langNative}>{l.native}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Mic */}
        <View style={styles.micSection}>
          <Animated.View style={[styles.pulseOuter, { transform:[{scale:pulseAnim}], opacity: recording?0.3:0 }]} />
          <TouchableOpacity onPress={recording ? stopPulse : simulateVoiceCapture} activeOpacity={0.85}>
            <LinearGradient colors={recording ? [C.red,'#922B21'] : [C.purple,'#7C3AED']} style={styles.micBtn}>
              {recording
                ? <Animated.View style={{transform:[{rotate:spin}]}}><Ionicons name="radio" size={36} color="#fff" /></Animated.View>
                : <Ionicons name="mic" size={36} color="#fff" />}
            </LinearGradient>
          </TouchableOpacity>
          <Text style={styles.micLabel}>{recording ? '🎙 Listening… tap to stop' : 'Tap to speak'}</Text>
          <Text style={styles.micHint}>{lang==='ta' ? 'தமிழில் அல்லது ஆங்கிலத்தில் பேசலாம்' : 'Say: "Book appointment with Dr. X tomorrow for fever"'}</Text>
        </View>

        {/* Transcript */}
        {transcript !== '' && (
          <Card>
            <Text style={styles.cardTitle}>Transcript</Text>
            <View style={styles.transcriptBox}>
              <Ionicons name={lang==='ta'?'language':'chatbubble-ellipses'} size={16} color={C.purple} style={{marginTop:2}} />
              <Text style={styles.transcriptText}>{transcript}</Text>
            </View>
            {extracted && (
              <View style={styles.extractedBox}>
                <Text style={styles.extractedTitle}>Extracted Information</Text>
                {[['person-outline','Doctor', extracted.doctor||'Not detected'],
                  ['calendar-outline','Date', extracted.date||'Not detected'],
                  ['time-outline','Time', extracted.time||'10:00 AM'],
                  ['medkit-outline','Reason', extracted.reason||'General Consultation']].map(([icon,label,val])=>(
                  <View key={label} style={styles.extRow}>
                    <Ionicons name={icon} size={15} color={C.teal} />
                    <Text style={styles.extLabel}>{label}:</Text>
                    <Text style={styles.extVal}>{val}</Text>
                  </View>
                ))}
              </View>
            )}
          </Card>
        )}

        {/* Edit & Confirm */}
        {extracted && (
          <Card>
            <Text style={styles.cardTitle}>Confirm & Edit</Text>
            <FormInput label="Doctor Name" icon="person-outline" value={form.doctorName} onChangeText={v=>setForm(p=>({...p,doctorName:v}))} placeholder="Doctor name" />
            <FormInput label="Date (YYYY-MM-DD)" icon="calendar-outline" value={form.appointmentDate} onChangeText={v=>setForm(p=>({...p,appointmentDate:v}))} placeholder="2025-12-31" />
            <FormInput label="Reason / Symptoms" icon="medkit-outline" value={form.reason} onChangeText={v=>setForm(p=>({...p,reason:v}))} placeholder="Chief complaint" />
            <PrimaryButton title="Confirm Voice Booking" onPress={confirmBooking} loading={loading} variant="primary" style={{marginTop:4}} />
          </Card>
        )}

        {/* Tips */}
        <Card>
          <Text style={styles.cardTitle}>Voice Tips</Text>
          {["Say the doctor's name clearly: 'Doctor Sharma'",
            "Mention date naturally: 'tomorrow', 'next Monday'",
            "Describe symptoms: 'chest pain', 'fever', 'headache'",
            lang==='ta' ? "Tamil: 'Doctor X இடம் appointment வேண்டும்'" : "English: 'Book appointment with Doctor X'"].map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <Text style={styles.tipNum}>{i+1}</Text>
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </Card>
        <View style={{height:30}} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  content: { padding:14, paddingBottom:40 },
  cardTitle: { fontSize:15, fontWeight:'800', color:C.text, marginBottom:14 },
  langRow: { flexDirection:'row', gap:12 },
  langCard: { flex:1, alignItems:'center', padding:14, borderRadius:14, borderWidth:2, borderColor:C.border, backgroundColor:C.bg },
  langActive: { borderColor:C.purple, backgroundColor:C.purpleLight },
  flag: { fontSize:28, marginBottom:6 },
  langLabel: { fontSize:14, fontWeight:'700', color:C.textMid },
  langNative: { fontSize:11, color:C.textSoft, marginTop:2 },
  micSection: { alignItems:'center', paddingVertical:28, position:'relative' },
  pulseOuter: { position:'absolute', width:140, height:140, borderRadius:70, backgroundColor:C.purple, top:'50%', marginTop:-36 },
  micBtn: { width:92, height:92, borderRadius:46, justifyContent:'center', alignItems:'center', elevation:10, shadowColor:C.purple, shadowOffset:{width:0,height:5}, shadowOpacity:0.45, shadowRadius:12 },
  micLabel: { marginTop:18, fontSize:15, fontWeight:'700', color:C.text },
  micHint: { marginTop:6, fontSize:12, color:C.textSoft, textAlign:'center', paddingHorizontal:30 },
  transcriptBox: { flexDirection:'row', gap:10, backgroundColor:C.purpleLight, borderRadius:10, padding:12, marginBottom:12 },
  transcriptText: { flex:1, fontSize:14, color:C.text, lineHeight:22 },
  extractedBox: { backgroundColor:C.bg, borderRadius:10, padding:12 },
  extractedTitle: { fontSize:12, fontWeight:'700', color:C.teal, marginBottom:8 },
  extRow: { flexDirection:'row', alignItems:'center', marginBottom:6, gap:6 },
  extLabel: { fontSize:13, fontWeight:'600', color:C.textMid, width:60 },
  extVal: { fontSize:13, color:C.text, flex:1 },
  tipRow: { flexDirection:'row', alignItems:'flex-start', marginBottom:8, gap:10 },
  tipNum: { width:20, height:20, borderRadius:10, backgroundColor:C.primaryBg, textAlign:'center', lineHeight:20, fontSize:11, fontWeight:'800', color:C.primaryMid },
  tipText: { flex:1, fontSize:13, color:C.textMid, lineHeight:20 },
});
export default VoiceBookingScreen;
