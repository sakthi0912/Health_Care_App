import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert, RefreshControl, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import { C, STATUS_COLORS } from '../../utils/colors';
import { formatDateTime, timeAgo } from '../../utils/helpers';
import api from '../../utils/api';

const DonorHomeScreen = ({ navigation }) => {
  const { user, updateUser, logout } = useAuth();
  const [available, setAvailable] = useState(user?.isAvailable || false);
  const [pendingReqs, setPendingReqs] = useState([]);
  const [stats, setStats] = useState({});
  const [eligibility, setEligibility] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [liveAlert, setLiveAlert] = useState(null);
  const alertScale = useRef(new Animated.Value(0)).current;
  const alertPulse = useRef(new Animated.Value(1)).current;

  const loadData = async () => {
    try {
      const [reqRes, statRes, eligRes] = await Promise.all([
        api.get('/emergency/matched-to-me'),
        api.get('/donors/my-stats'),
        api.get('/donors/eligibility'),
      ]);
      setPendingReqs(reqRes.requests || []);
      setStats(statRes.stats || {});
      setEligibility(eligRes);
    } catch {}
  };

  useEffect(() => {
    loadData();
    const socket = getSocket();
    if (socket) {
      socket.on('emergency:new_request', (data) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        setLiveAlert(data);
        Animated.spring(alertScale, { toValue:1, tension:100, friction:8, useNativeDriver:true }).start();
        Animated.loop(Animated.sequence([
          Animated.timing(alertPulse, {toValue:1.05, duration:600, useNativeDriver:true}),
          Animated.timing(alertPulse, {toValue:1, duration:600, useNativeDriver:true}),
        ])).start();
        loadData();
      });
    }
    return () => getSocket()?.off('emergency:new_request');
  }, []);

  const toggleAvailable = async (val) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      let lat, lng;
      if (status === 'granted') {
        const l = await Location.getCurrentPositionAsync({});
        lat = l.coords.latitude; lng = l.coords.longitude;
      }
      await api.put('/donors/go-live', { isAvailable: val, latitude: lat, longitude: lng });
      setAvailable(val);
      updateUser({ ...user, isAvailable: val });
      Haptics.impactAsync(val ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    } catch (err) { Alert.alert('Error', err.message); }
  };

  const respond = async (requestId, action) => {
    try {
      await api.put(`/emergency/${requestId}/respond`, { action });
      Haptics.notificationAsync(action==='accept' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
      setLiveAlert(null);
      alertScale.setValue(0);
      loadData();
      if (action === 'accept') Alert.alert('✅ Accepted!', 'The patient has been notified. Please head to the hospital immediately.');
    } catch (err) { Alert.alert('Error', err.message); }
  };

  const onRefresh = async () => { setRefreshing(true); await loadData(); setRefreshing(false); };

  const STAT_ITEMS = [
    { label:'Donations', val: stats.totalDonations||0, icon:'heart', color:C.red },
    { label:'Accepted', val: stats.acceptedRequests||0, icon:'checkmark-circle', color:C.greenMid },
    { label:'Rate', val:`${stats.acceptanceRate||100}%`, icon:'star', color:C.amberMid },
    { label:'Avg Time', val: stats.avgResponseMinutes>0?`${stats.avgResponseMinutes}m`:'—', icon:'time', color:C.primaryMid },
  ];

  return (
    <ScrollView style={styles.screen} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.red} />} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <LinearGradient colors={available?['#1A7A4A','#27AE60']:['#334155','#475569']} style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerGreet}>Donor Dashboard</Text>
            <Text style={styles.headerName}>{user?.name}</Text>
            <View style={styles.bloodBadge}><Text style={styles.bloodBadgeText}>🩸 {user?.bloodType||'Not set'}</Text></View>
          </View>
          <View style={styles.headerBtns}>
            <TouchableOpacity onPress={()=>navigation.navigate('Notifications')} style={styles.hBtn}>
              <Ionicons name="notifications" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={()=>navigation.navigate('Profile')} style={styles.hBtn}>
              <Ionicons name="person" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
        {/* Availability toggle */}
        <View style={styles.availRow}>
          <View style={styles.availLeft}>
            <View style={[styles.statusDot, {backgroundColor: available?'#4ADE80':'#FCD34D'}]} />
            <View>
              <Text style={styles.availLabel}>{available?'AVAILABLE':'UNAVAILABLE'}</Text>
              <Text style={styles.availSub}>{available?'You appear in emergency donor search':'Toggle ON to receive emergency alerts'}</Text>
            </View>
          </View>
          <Switch value={available} onValueChange={toggleAvailable} thumbColor="#fff" trackColor={{true:'#4ADE80', false:'#94A3B8'}} style={{transform:[{scaleX:1.1},{scaleY:1.1}]}} />
        </View>
      </LinearGradient>

      {/* LIVE Alert */}
      {liveAlert && (
        <Animated.View style={[styles.liveAlert, {transform:[{scale:alertScale}]}]}>
          <Animated.View style={{transform:[{scale:alertPulse}]}}>
            <LinearGradient colors={[C.red,'#7F1D1D']} style={styles.liveAlertInner}>
              <View style={styles.liveAlertHeader}>
                <Ionicons name="alert-circle" size={24} color="#fff" />
                <Text style={styles.liveAlertTitle}>🚨 LIVE EMERGENCY REQUEST</Text>
              </View>
              <View style={styles.liveAlertBody}>
                <Text style={styles.liveAlertDetail}>Type: {liveAlert.type==='blood'?'Blood':'Breast Milk'} {liveAlert.bloodType?`· ${liveAlert.bloodType}`:''}</Text>
                <Text style={styles.liveAlertDetail}>Urgency: {liveAlert.urgencyLevel?.toUpperCase()}</Text>
                <Text style={styles.liveAlertDetail}>Hospital: {liveAlert.hospitalName}</Text>
                <Text style={styles.liveAlertDetail}>Distance: ~{liveAlert.distanceKm?.toFixed(1)||'?'}km away</Text>
                <Text style={styles.liveAlertDetail}>Composite Score: {liveAlert.compositeScore}/100</Text>
              </View>
              <View style={styles.liveAlertBtns}>
                <TouchableOpacity style={styles.acceptBtn} onPress={()=>respond(liveAlert.requestId,'accept')}>
                  <Ionicons name="checkmark-circle" size={18} color="#fff" />
                  <Text style={styles.alertBtnText}>ACCEPT</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.declineBtn} onPress={()=>respond(liveAlert.requestId,'decline')}>
                  <Ionicons name="close-circle" size={18} color={C.red} />
                  <Text style={[styles.alertBtnText, {color:C.red}]}>DECLINE</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </Animated.View>
        </Animated.View>
      )}

      {/* Stats */}
      <View style={styles.statsGrid}>
        {STAT_ITEMS.map(s => (
          <View key={s.label} style={styles.statCard}>
            <Ionicons name={s.icon} size={20} color={s.color} />
            <Text style={[styles.statVal, {color:s.color}]}>{s.val}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Eligibility */}
      {eligibility && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Donor Eligibility</Text>
          {eligibility.eligible
            ? <View style={styles.eligOk}><Ionicons name="checkmark-circle" size={18} color={C.greenMid} /><Text style={styles.eligOkText}>You are eligible to donate</Text></View>
            : eligibility.issues?.map(issue => (
              <View key={issue} style={styles.eligIssue}><Ionicons name="warning" size={16} color={C.amberMid} /><Text style={styles.eligIssueText}>{issue}</Text></View>
            ))
          }
        </Card>
      )}

      {/* Pending Requests */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Pending Emergency Requests ({pendingReqs.length})</Text>
        {pendingReqs.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="heart-outline" size={40} color={C.textSoft} />
            <Text style={styles.emptyText}>{available ? 'No pending requests right now' : 'Enable availability to receive requests'}</Text>
          </Card>
        ) : pendingReqs.map(req => (
          <Card key={req._id} style={[styles.reqCard, {borderLeftColor: req.urgencyLevel==='critical'?C.red:req.urgencyLevel==='high'?C.amberMid:C.greenMid}]}>
            <View style={styles.reqHeader}>
              <Ionicons name={req.type==='blood'?'water':'heart-circle'} size={18} color={req.type==='blood'?C.red:C.purple} />
              <Text style={styles.reqTitle}>{req.type==='blood'?'Blood':'Breast Milk'} {req.bloodType?`· ${req.bloodType}`:''}</Text>
              <Badge label={req.urgencyLevel} color={req.urgencyLevel==='critical'?C.red:req.urgencyLevel==='high'?C.amberMid:C.greenMid} />
            </View>
            <Text style={styles.reqHospital}>{req.hospitalName}</Text>
            {req.seeker && <Text style={styles.reqContact}>Contact: {req.seeker.name} · {req.seeker.phone}</Text>}
            <Text style={styles.reqTime}>{timeAgo(req.createdAt)}</Text>
            <View style={styles.reqBtns}>
              <TouchableOpacity style={styles.reqAccept} onPress={()=>respond(req._id,'accept')}>
                <Ionicons name="checkmark" size={16} color="#fff" />
                <Text style={styles.reqAcceptText}>Accept</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.reqDecline} onPress={()=>respond(req._id,'decline')}>
                <Text style={styles.reqDeclineText}>Decline</Text>
              </TouchableOpacity>
            </View>
          </Card>
        ))}
      </View>
      <View style={{height:30}} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex:1, backgroundColor:C.bg },
  header: { paddingTop:52, paddingHorizontal:20, paddingBottom:20, borderBottomLeftRadius:24, borderBottomRightRadius:24 },
  headerTop: { flexDirection:'row', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20 },
  headerGreet: { fontSize:12, color:'rgba(255,255,255,0.75)', fontWeight:'600', textTransform:'uppercase', letterSpacing:1 },
  headerName: { fontSize:22, fontWeight:'900', color:'#fff', marginTop:2 },
  bloodBadge: { backgroundColor:'rgba(255,255,255,0.2)', alignSelf:'flex-start', paddingHorizontal:10, paddingVertical:4, borderRadius:10, marginTop:6 },
  bloodBadgeText: { color:'#fff', fontWeight:'700', fontSize:12 },
  headerBtns: { flexDirection:'row', gap:8 },
  hBtn: { width:40, height:40, borderRadius:20, backgroundColor:'rgba(255,255,255,0.2)', justifyContent:'center', alignItems:'center' },
  availRow: { flexDirection:'row', alignItems:'center', backgroundColor:'rgba(255,255,255,0.15)', borderRadius:16, padding:14 },
  availLeft: { flex:1, flexDirection:'row', alignItems:'center', gap:10 },
  statusDot: { width:12, height:12, borderRadius:6 },
  availLabel: { fontSize:13, fontWeight:'800', color:'#fff' },
  availSub: { fontSize:11, color:'rgba(255,255,255,0.75)', marginTop:2 },
  liveAlert: { margin:14, borderRadius:16, overflow:'hidden' },
  liveAlertInner: { padding:16 },
  liveAlertHeader: { flexDirection:'row', alignItems:'center', gap:8, marginBottom:12 },
  liveAlertTitle: { color:'#fff', fontWeight:'900', fontSize:16 },
  liveAlertBody: { backgroundColor:'rgba(0,0,0,0.2)', borderRadius:10, padding:12, marginBottom:12 },
  liveAlertDetail: { color:'rgba(255,255,255,0.9)', fontSize:13, lineHeight:24 },
  liveAlertBtns: { flexDirection:'row', gap:10 },
  acceptBtn: { flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, backgroundColor:'rgba(255,255,255,0.25)', borderRadius:12, padding:13 },
  declineBtn: { flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, backgroundColor:'#fff', borderRadius:12, padding:13 },
  alertBtnText: { color:'#fff', fontWeight:'800', fontSize:14 },
  statsGrid: { flexDirection:'row', padding:14, gap:8 },
  statCard: { flex:1, backgroundColor:'#fff', borderRadius:12, padding:12, alignItems:'center', elevation:2, shadowColor:'#000', shadowOffset:{width:0,height:1}, shadowOpacity:0.06, shadowRadius:4, borderWidth:1, borderColor:C.border },
  statVal: { fontSize:20, fontWeight:'900', marginTop:6 },
  statLabel: { fontSize:10, color:C.textSoft, marginTop:2, fontWeight:'600', textAlign:'center' },
  section: { paddingHorizontal:14, marginBottom:4 },
  sectionTitle: { fontSize:16, fontWeight:'800', color:C.text, marginBottom:10 },
  eligOk: { flexDirection:'row', alignItems:'center', gap:8, backgroundColor:C.greenLight, padding:12, borderRadius:10 },
  eligOkText: { color:C.green, fontWeight:'700', fontSize:14 },
  eligIssue: { flexDirection:'row', alignItems:'center', gap:8, backgroundColor:C.amberLight, padding:10, borderRadius:8, marginBottom:6 },
  eligIssueText: { color:C.amber, fontSize:13, flex:1 },
  emptyCard: { alignItems:'center', paddingVertical:28 },
  emptyText: { color:C.textSoft, fontSize:14, marginTop:10, textAlign:'center' },
  reqCard: { borderLeftWidth:5, marginBottom:8 },
  reqHeader: { flexDirection:'row', alignItems:'center', gap:8, marginBottom:6 },
  reqTitle: { flex:1, fontSize:14, fontWeight:'700', color:C.text },
  reqHospital: { fontSize:13, color:C.textMid, fontWeight:'600', marginBottom:2 },
  reqContact: { fontSize:12, color:C.textSoft, marginBottom:2 },
  reqTime: { fontSize:11, color:C.textSoft, marginBottom:10 },
  reqBtns: { flexDirection:'row', gap:8 },
  reqAccept: { flex:2, flexDirection:'row', justifyContent:'center', alignItems:'center', gap:6, backgroundColor:C.greenMid, borderRadius:10, padding:11 },
  reqAcceptText: { color:'#fff', fontWeight:'700', fontSize:14 },
  reqDecline: { flex:1, justifyContent:'center', alignItems:'center', backgroundColor:C.bg, borderRadius:10, padding:11, borderWidth:1, borderColor:C.border },
  reqDeclineText: { color:C.textSoft, fontWeight:'600', fontSize:13 },
});
export default DonorHomeScreen;
