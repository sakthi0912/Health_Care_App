import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import GradientHeader from '../../components/GradientHeader';
import Card from '../../components/Card';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import Badge from '../../components/Badge';
import { C, STATUS_COLORS } from '../../utils/colors';
import { formatDateTime } from '../../utils/helpers';
import { getSocket } from '../../services/socket';
import api from '../../utils/api';

const BLOOD_TYPES = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const URGENCY_CFG = {
  critical: { color:C.red,   bg:C.redLight,   label:'Critical',  desc:'50km radius · Immediate response', icon:'alert-circle' },
  high:     { color:C.amberMid, bg:C.amberLight, label:'High',  desc:'25km radius · Within 2 hours',   icon:'warning' },
  standard: { color:C.greenMid, bg:C.greenLight, label:'Standard',desc:'10km radius · Standard priority', icon:'checkmark-circle' },
};

const EmergencyRequestScreen = ({ navigation }) => {
  const [tab, setTab] = useState('create');
  const [type, setType] = useState('blood');
  const [bloodType, setBloodType] = useState('');
  const [urgency, setUrgency] = useState('high');
  const [hospital, setHospital] = useState('');
  const [hospitalAddr, setHospitalAddr] = useState('');
  const [patientName, setPatientName] = useState('');
  const [ward, setWard] = useState('');
  const [units, setUnits] = useState('1');
  const [description, setDescription] = useState('');
  const [loc, setLoc] = useState(null);
  const [locLoading, setLocLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [myRequests, setMyRequests] = useState([]);
  const [liveUpdate, setLiveUpdate] = useState(null);
  const alertAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    getLocation();
    loadMyRequests();
    const socket = getSocket();
    if (socket) {
      socket.on('emergency:donor_accepted', (data) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setLiveUpdate(data);
        Animated.spring(alertAnim, { toValue:1, useNativeDriver:true }).start();
        loadMyRequests();
      });
    }
    return () => getSocket()?.off('emergency:donor_accepted');
  }, []);

  const getLocation = async () => {
    setLocLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const l = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        setLoc(l.coords);
      }
    } catch {} finally { setLocLoading(false); }
  };

  const loadMyRequests = async () => {
    try { const d = await api.get('/emergency/mine'); setMyRequests(d.requests || []); } catch {}
  };

  const submit = async () => {
    if (!hospital.trim()) { Alert.alert('Required', 'Hospital name is required'); return; }
    if (type === 'blood' && !bloodType) { Alert.alert('Required', 'Blood type is required'); return; }
    if (!loc) { Alert.alert('Location Needed', 'Please enable GPS and retry'); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setSending(true);
    try {
      const res = await api.post('/emergency', {
        type, bloodType, urgencyLevel: urgency, hospitalName: hospital, hospitalAddress: hospitalAddr,
        patientName, wardNumber: ward, description, unitsRequired: parseInt(units)||1,
        latitude: loc.latitude, longitude: loc.longitude,
      });
      Alert.alert('🚨 Request Sent!', `${res.matchedCount} nearby donor(s) notified instantly via WebSocket!`, [
        { text: 'Track Status', onPress: () => setTab('history') }
      ]);
      loadMyRequests();
    } catch (err) { Alert.alert('Error', err.message); }
    finally { setSending(false); }
  };

  const fulfill = async (id) => {
    try { await api.put(`/emergency/${id}/fulfill`); loadMyRequests(); Alert.alert('✅', 'Marked as fulfilled. Thank you!'); }
    catch (err) { Alert.alert('Error', err.message); }
  };

  return (
    <View style={{flex:1, backgroundColor:C.bg}}>
      <GradientHeader title="Emergency Donor" subtitle="Real-time AI Matching" onBack={()=>navigation.goBack()} colors={['#C0392B','#E74C3C']} />

      {/* Live donor accepted banner */}
      {liveUpdate && (
        <Animated.View style={[styles.liveBanner, {transform:[{scale:alertAnim}]}]}>
          <LinearGradient colors={[C.green,'#1A7A4A']} style={styles.liveBannerInner}>
            <Ionicons name="checkmark-circle" size={22} color="#fff" />
            <View style={{flex:1, marginLeft:10}}>
              <Text style={styles.liveBannerTitle}>Donor Accepted! 🎉</Text>
              <Text style={styles.liveBannerSub}>{liveUpdate.donorName} ({liveUpdate.donorBloodType}) · Call: {liveUpdate.donorPhone}</Text>
            </View>
            <TouchableOpacity onPress={()=>setLiveUpdate(null)}><Ionicons name="close" size={18} color="#fff" /></TouchableOpacity>
          </LinearGradient>
        </Animated.View>
      )}

      <View style={styles.tabs}>
        {[['create','New Request'],['history','My Requests']].map(([t,l])=>(
          <TouchableOpacity key={t} style={[styles.tab, tab===t&&styles.tabActive]} onPress={()=>setTab(t)}>
            <Text style={[styles.tabText, tab===t&&styles.tabTextActive]}>{l}</Text>
            {t==='history'&&myRequests.length>0 && <View style={styles.tabBadge}><Text style={styles.tabBadgeText}>{myRequests.length}</Text></View>}
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'create' ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Type */}
          <Card>
            <Text style={styles.cardTitle}>Donation Type</Text>
            <View style={styles.typeRow}>
              {[{id:'blood',icon:'water',label:'Blood Donation',colors:['#C0392B','#E74C3C']},
                {id:'breast_milk',icon:'heart-circle',label:'Breast Milk',colors:['#5B21B6','#7C3AED']}].map(t=>(
                <TouchableOpacity key={t.id} style={[styles.typeCard, type===t.id&&styles.typeCardActive]} onPress={()=>setType(t.id)}>
                  <LinearGradient colors={type===t.id?t.colors:['#F1F5F9','#E2E8F0']} style={styles.typeIcon}>
                    <Ionicons name={t.icon} size={28} color={type===t.id?'#fff':C.textSoft} />
                  </LinearGradient>
                  <Text style={[styles.typeLabel, type===t.id&&{color:t.colors[0], fontWeight:'800'}]}>{t.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* Blood Type */}
          {type==='blood' && (
            <Card>
              <Text style={styles.cardTitle}>Required Blood Type *</Text>
              <View style={styles.bloodGrid}>
                {BLOOD_TYPES.map(bt=>(
                  <TouchableOpacity key={bt} style={[styles.bloodChip, bloodType===bt&&styles.bloodChipActive]} onPress={()=>setBloodType(bt===bloodType?'':bt)}>
                    <Text style={[styles.bloodChipText, bloodType===bt&&{color:'#fff'}]}>{bt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}

          {/* Urgency */}
          <Card>
            <Text style={styles.cardTitle}>Urgency Level</Text>
            {Object.entries(URGENCY_CFG).map(([key,cfg])=>(
              <TouchableOpacity key={key} style={[styles.urgRow, urgency===key&&{backgroundColor:cfg.bg, borderColor:cfg.color}]} onPress={()=>setUrgency(key)}>
                <Ionicons name={cfg.icon} size={20} color={urgency===key?cfg.color:C.textSoft} />
                <View style={{flex:1, marginLeft:10}}>
                  <Text style={[styles.urgLabel, urgency===key&&{color:cfg.color}]}>{cfg.label}</Text>
                  <Text style={styles.urgDesc}>{cfg.desc}</Text>
                </View>
                {urgency===key && <Ionicons name="checkmark-circle" size={18} color={cfg.color} />}
              </TouchableOpacity>
            ))}
          </Card>

          {/* Hospital Details */}
          <Card>
            <Text style={styles.cardTitle}>Hospital Details</Text>
            <FormInput label="Hospital Name *" icon="business-outline" placeholder="Apollo Hospital, Chennai" value={hospital} onChangeText={setHospital} />
            <FormInput label="Hospital Address" icon="location-outline" placeholder="Full address" value={hospitalAddr} onChangeText={setHospitalAddr} />
            <FormInput label="Patient Name (who needs blood)" icon="person-outline" placeholder="Patient name" value={patientName} onChangeText={setPatientName} />
            <FormInput label="Ward / Room Number" icon="bed-outline" placeholder="e.g. ICU Ward 3" value={ward} onChangeText={setWard} />
            <FormInput label="Units Required" icon="flask-outline" placeholder="1" value={units} onChangeText={setUnits} keyboardType="numeric" />
            <FormInput label="Additional Info" icon="chatbubble-outline" placeholder="Patient condition, urgency details..." value={description} onChangeText={setDescription} multiline />
          </Card>

          {/* Location */}
          <Card>
            <View style={styles.locRow}>
              <View style={[styles.locDot, {backgroundColor: loc?C.greenMid:C.amberMid}]} />
              <View style={{flex:1}}>
                <Text style={styles.locText}>{locLoading?'Getting GPS location…': loc?`Location ready (${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)})`: 'Location not detected'}</Text>
                {!loc&&!locLoading && <Text style={styles.locHint}>GPS location needed for donor matching</Text>}
              </View>
              {!loc && !locLoading && (
                <TouchableOpacity style={styles.retryBtn} onPress={getLocation}>
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              )}
            </View>
          </Card>

          <PrimaryButton title="🚨 Send Emergency Request" onPress={submit} loading={sending} variant="danger" style={{marginTop:8}} />
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {myRequests.length===0 ? (
            <View style={styles.empty}><Ionicons name="alert-circle-outline" size={52} color={C.textSoft} /><Text style={styles.emptyText}>No emergency requests yet</Text></View>
          ) : myRequests.map(req => {
            const urg = URGENCY_CFG[req.urgencyLevel] || URGENCY_CFG.high;
            return (
              <Card key={req._id} style={[styles.reqCard, {borderLeftColor:urg.color}]}>
                <View style={styles.reqHeader}>
                  <Ionicons name={req.type==='blood'?'water':'heart-circle'} size={20} color={urg.color} />
                  <View style={{flex:1, marginLeft:8}}>
                    <Text style={styles.reqCode}>{req.requestCode}</Text>
                    <Text style={styles.reqType}>{req.type==='blood'?'Blood':'Breast Milk'} {req.bloodType?`· ${req.bloodType}`:''}</Text>
                  </View>
                  <Badge label={req.status.replace('_',' ')} color={STATUS_COLORS[req.status]||C.textSoft} />
                </View>
                <Text style={styles.reqHospital}>{req.hospitalName}</Text>
                <Text style={styles.reqDate}>{formatDateTime(req.createdAt)}</Text>
                <View style={styles.reqStats}>
                  <Text style={styles.reqStatText}>{req.matchedDonors?.length||0} matched · </Text>
                  <Text style={[styles.reqStatText, {color:urg.color}]}>{req.urgencyLevel?.toUpperCase()}</Text>
                </View>
                {req.acceptedDonor && (
                  <View style={[styles.donorAccepted, {backgroundColor:C.greenLight}]}>
                    <Ionicons name="person-circle" size={18} color={C.greenMid} />
                    <View style={{flex:1, marginLeft:8}}>
                      <Text style={styles.donorName}>{req.acceptedDonor.name} ({req.acceptedDonor.bloodType})</Text>
                      <Text style={styles.donorPhone}>📞 {req.acceptedDonor.phone}</Text>
                    </View>
                    {req.status==='matched' && (
                      <TouchableOpacity style={styles.fulfillBtn} onPress={()=>fulfill(req._id)}>
                        <Text style={styles.fulfillText}>Mark Done</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
                {!req.acceptedDonor && req.status==='searching' && (
                  <View style={styles.searchingRow}>
                    <Ionicons name="hourglass-outline" size={14} color={C.amberMid} />
                    <Text style={styles.searchingText}>Waiting for donor response…</Text>
                  </View>
                )}
              </Card>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  liveBanner: { margin:12, marginBottom:0, borderRadius:14, overflow:'hidden' },
  liveBannerInner: { flexDirection:'row', alignItems:'center', padding:14 },
  liveBannerTitle: { color:'#fff', fontWeight:'800', fontSize:14 },
  liveBannerSub: { color:'rgba(255,255,255,0.85)', fontSize:12, marginTop:2 },
  tabs: { flexDirection:'row', backgroundColor:'#fff', borderBottomWidth:1, borderColor:C.border },
  tab: { flex:1, paddingVertical:13, alignItems:'center', flexDirection:'row', justifyContent:'center', gap:6 },
  tabActive: { borderBottomWidth:3, borderBottomColor:C.red },
  tabText: { fontSize:14, fontWeight:'600', color:C.textSoft },
  tabTextActive: { color:C.red },
  tabBadge: { backgroundColor:C.red, borderRadius:10, minWidth:18, height:18, justifyContent:'center', alignItems:'center', paddingHorizontal:4 },
  tabBadgeText: { color:'#fff', fontSize:10, fontWeight:'800' },
  content: { padding:14, paddingBottom:40 },
  cardTitle: { fontSize:15, fontWeight:'800', color:C.text, marginBottom:14 },
  typeRow: { flexDirection:'row', gap:12 },
  typeCard: { flex:1, alignItems:'center', padding:16, borderRadius:16, borderWidth:2, borderColor:C.border, backgroundColor:C.bg },
  typeCardActive: { borderColor:'transparent' },
  typeIcon: { width:60, height:60, borderRadius:30, justifyContent:'center', alignItems:'center', marginBottom:10 },
  typeLabel: { fontSize:13, fontWeight:'600', color:C.textMid, textAlign:'center' },
  bloodGrid: { flexDirection:'row', flexWrap:'wrap', gap:8 },
  bloodChip: { width:'22%', aspectRatio:1.3, justifyContent:'center', alignItems:'center', borderRadius:10, borderWidth:2, borderColor:C.border, backgroundColor:C.bg },
  bloodChipActive: { backgroundColor:C.red, borderColor:C.red },
  bloodChipText: { fontSize:14, fontWeight:'800', color:C.textMid },
  urgRow: { flexDirection:'row', alignItems:'center', padding:12, borderRadius:12, borderWidth:1.5, borderColor:C.border, marginBottom:8 },
  urgLabel: { fontSize:14, fontWeight:'700', color:C.text },
  urgDesc: { fontSize:11, color:C.textSoft, marginTop:1 },
  locRow: { flexDirection:'row', alignItems:'center', gap:10 },
  locDot: { width:10, height:10, borderRadius:5, flexShrink:0 },
  locText: { fontSize:13, color:C.text, fontWeight:'600' },
  locHint: { fontSize:11, color:C.textSoft, marginTop:2 },
  retryBtn: { backgroundColor:C.primaryBg, paddingHorizontal:12, paddingVertical:6, borderRadius:8 },
  retryText: { color:C.primaryMid, fontWeight:'700', fontSize:12 },
  empty: { alignItems:'center', paddingTop:60 },
  emptyText: { color:C.textSoft, fontSize:15, marginTop:12 },
  reqCard: { borderLeftWidth:5, marginBottom:8 },
  reqHeader: { flexDirection:'row', alignItems:'center', marginBottom:6 },
  reqCode: { fontSize:11, color:C.textSoft, fontWeight:'600' },
  reqType: { fontSize:14, fontWeight:'700', color:C.text },
  reqHospital: { fontSize:13, color:C.textMid, marginBottom:2 },
  reqDate: { fontSize:11, color:C.textSoft, marginBottom:6 },
  reqStats: { flexDirection:'row', marginBottom:6 },
  reqStatText: { fontSize:12, color:C.textSoft, fontWeight:'600' },
  donorAccepted: { borderRadius:10, padding:12, flexDirection:'row', alignItems:'center', marginTop:4 },
  donorName: { fontSize:14, fontWeight:'800', color:C.green },
  donorPhone: { fontSize:12, color:C.textMid, marginTop:2 },
  fulfillBtn: { backgroundColor:C.green, paddingHorizontal:12, paddingVertical:6, borderRadius:8 },
  fulfillText: { color:'#fff', fontWeight:'700', fontSize:12 },
  searchingRow: { flexDirection:'row', alignItems:'center', gap:6, marginTop:4 },
  searchingText: { fontSize:12, color:C.amberMid, fontWeight:'600' },
});
export default EmergencyRequestScreen;
