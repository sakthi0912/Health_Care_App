import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import ShapChart from '../../components/ShapChart';
import TriageBadge from '../../components/TriageBadge';
import { C, STATUS_COLORS, TRIAGE_COLORS } from '../../utils/colors';
import { friendlyDate, timeAgo } from '../../utils/helpers';
import api from '../../utils/api';

const TABS = ['queue','flagged','emergency'];

const StaffDashboardScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState('queue');
  const [queue, setQueue] = useState([]);
  const [flagged, setFlagged] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [stats, setStats] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState({});

  const load = useCallback(async () => {
    try {
      const [qRes, fRes, emRes, stRes] = await Promise.all([
        api.get('/appointments/queue'),
        api.get('/appointments/flagged'),
        api.get('/emergency/all?status=searching&limit=20'),
        api.get('/admin/stats'),
      ]);
      setQueue(qRes.appointments || []);
      setFlagged(fRes.appointments || []);
      setEmergencies(emRes.requests || []);
      setStats(stRes.stats || {});
    } catch {}
  }, []);

  useEffect(() => {
    load();
    const socket = getSocket();
    if (socket) {
      socket.on('appointment:ai_flagged', (data) => {
        Alert.alert('⚠️ AI Flagged', `${data.patientName}: ${data.recommendation}`);
        load();
      });
      socket.on('appointment:critical_triage', (data) => {
        Alert.alert('🔴 Critical Triage', `${data.patientName}: ${data.label}`);
        load();
      });
      socket.on('emergency:created', (data) => {
        load();
      });
    }
    return () => { const s=getSocket(); s?.off('appointment:ai_flagged'); s?.off('appointment:critical_triage'); s?.off('emergency:created'); };
  }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  const toggle = (id) => setExpanded(p => ({...p, [id]: !p[id]}));

  const updateStatus = async (id, status) => {
    try { await api.put(`/appointments/${id}/status`, { status }); load(); }
    catch (err) { Alert.alert('Error', err.message); }
  };

  const STAT_CARDS = [
    {icon:'today',     label:"Today's Queue", val:queue.length,         color:C.primaryMid},
    {icon:'warning',   label:'AI Flagged',    val:flagged.length,       color:C.amberMid},
    {icon:'alert-circle', label:'Emergencies',val:emergencies.length,   color:C.red},
    {icon:'people',    label:'Online Users',  val:stats.onlineUsers||0, color:C.teal},
  ];

  const TAB_CFG = {
    queue:     { label:`Queue (${queue.length})`,         color:C.primaryMid },
    flagged:   { label:`AI Flagged (${flagged.length})`,  color:C.amberMid },
    emergency: { label:`Emergency (${emergencies.length})`, color:C.red },
  };

  return (
    <View style={{flex:1, backgroundColor:C.bg}}>
      <LinearGradient colors={['#0E7490','#0891B2']} style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerRole}>STAFF DASHBOARD</Text>
            <Text style={styles.headerName}>{user?.name}</Text>
            <Text style={styles.headerDept}>{user?.department || 'Medical Staff'}</Text>
          </View>
          <View style={styles.headerBtns}>
            <TouchableOpacity onPress={()=>navigation.navigate('Notifications')} style={styles.hBtn}><Ionicons name="notifications" size={22} color="#fff" /></TouchableOpacity>
            <TouchableOpacity onPress={()=>Alert.alert('Logout','',[ {text:'Cancel'},{text:'Logout',onPress:logout}])} style={styles.hBtn}><Ionicons name="log-out-outline" size={22} color="#fff" /></TouchableOpacity>
          </View>
        </View>
        <View style={styles.statsRow}>
          {STAT_CARDS.map(s=>(
            <View key={s.label} style={styles.statCard}>
              <Ionicons name={s.icon} size={18} color="#fff" />
              <Text style={styles.statVal}>{s.val}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabs}>
        {TABS.map(t=>(
          <TouchableOpacity key={t} style={[styles.tab, tab===t&&{borderBottomColor:TAB_CFG[t].color}]} onPress={()=>setTab(t)}>
            <Text style={[styles.tabText, tab===t&&{color:TAB_CFG[t].color}]}>{TAB_CFG[t].label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} showsVerticalScrollIndicator={false}>

        {/* Today's Queue */}
        {tab==='queue' && (
          queue.length===0 ? <View style={styles.empty}><Ionicons name="checkmark-circle" size={50} color={C.greenMid}/><Text style={styles.emptyText}>Queue is clear</Text></View>
          : queue.map(apt => (
            <Card key={apt._id} style={styles.aptCard}>
              <TouchableOpacity onPress={()=>toggle(apt._id)}>
                <View style={styles.aptRow}>
                  {apt.triage?.triageCode ? <TriageBadge code={apt.triage.triageCode} /> : <View style={styles.noTriage}><Text style={styles.noTriageText}>—</Text></View>}
                  <View style={styles.aptInfo}>
                    <Text style={styles.patientName}>{apt.patient?.name}</Text>
                    <Text style={styles.aptDetail}>Dr. {apt.doctorName} · {apt.timeSlot}</Text>
                    {apt.chiefComplaint ? <Text style={styles.aptComplaint} numberOfLines={1}>{apt.chiefComplaint}</Text> : null}
                  </View>
                  <View style={styles.aptRight}>
                    <Badge label={apt.status.replace('_',' ')} color={STATUS_COLORS[apt.status]||C.textSoft} />
                    {apt.aiPrediction?.isFlagged && <Text style={styles.flagTag}>⚠ AI</Text>}
                  </View>
                  <Ionicons name={expanded[apt._id]?'chevron-up':'chevron-down'} size={16} color={C.textSoft} />
                </View>
              </TouchableOpacity>
              {expanded[apt._id] && (
                <View style={styles.expandBox}>
                  {apt.aiPrediction?.reliabilityScore != null && (
                    <>
                      <View style={styles.aiRow}>
                        <Text style={styles.aiLabel}>Reliability: {apt.aiPrediction.reliabilityScore}%</Text>
                        <Text style={[styles.aiRisk, {color: apt.aiPrediction.isFlagged?C.red:C.greenMid}]}>No-show risk: {apt.aiPrediction.noShowRisk}%</Text>
                      </View>
                      {apt.aiPrediction.recommendation ? (
  <View style={styles.recBox}>
    <Ionicons name="bulb-outline" size={13} color={C.amberMid} />
    <Text style={styles.recText}>
      {apt.aiPrediction.recommendation}
    </Text>
  </View>
) : null}
                      {apt.aiPrediction.shapValues && <ShapChart shapValues={apt.aiPrediction.shapValues} />}
                    </>
                  )}
                  {apt.patient?.phone && <Text style={styles.ptPhone}>📞 {apt.patient.phone}</Text>}
                  {['scheduled','confirmed'].includes(apt.status) && (
                    <View style={styles.actionRow}>
                      <TouchableOpacity style={[styles.actionBtn, {backgroundColor:C.greenMid}]} onPress={()=>updateStatus(apt._id,'confirmed')}>
                        <Text style={styles.actionBtnText}>Confirm</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.actionBtn, {backgroundColor:C.teal}]} onPress={()=>updateStatus(apt._id,'completed')}>
                        <Text style={styles.actionBtnText}>Complete</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.actionBtn, {backgroundColor:C.amberMid}]} onPress={()=>updateStatus(apt._id,'no_show')}>
                        <Text style={styles.actionBtnText}>No-Show</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </Card>
          ))
        )}

        {/* AI Flagged */}
        {tab==='flagged' && (
          flagged.length===0 ? <View style={styles.empty}><Ionicons name="checkmark-circle" size={50} color={C.greenMid}/><Text style={styles.emptyText}>No flagged appointments</Text></View>
          : flagged.map(apt => (
            <Card key={apt._id} style={[styles.aptCard, {borderTopWidth:3, borderTopColor:C.amberMid}]}>
              <View style={styles.aptRow}>
                <View style={styles.aptInfo}>
                  <Text style={styles.patientName}>{apt.patient?.name}</Text>
                  <Text style={styles.aptDetail}>Dr. {apt.doctorName} · {friendlyDate(apt.appointmentDate)}</Text>
                </View>
                <View style={{alignItems:'flex-end'}}>
                  <Text style={[styles.riskScore, {color:C.red}]}>{apt.aiPrediction?.noShowRisk}% risk</Text>
                  <Text style={styles.reliabilityText}>Reliability: {apt.aiPrediction?.reliabilityScore}%</Text>
                </View>
              </View>
              {apt.aiPrediction?.recommendation && (
                <View style={styles.recBox}><Ionicons name="bulb-outline" size={13} color={C.amberMid} /><Text style={styles.recText}>{apt.aiPrediction.recommendation}</Text></View>
              )}
              {apt.aiPrediction?.shapValues && <ShapChart shapValues={apt.aiPrediction.shapValues} />}
              {apt.patient?.phone && <Text style={styles.ptPhone}>📞 {apt.patient.phone}</Text>}
            </Card>
          ))
        )}

        {/* Emergency */}
        {tab==='emergency' && (
          emergencies.length===0 ? <View style={styles.empty}><Ionicons name="checkmark-circle" size={50} color={C.greenMid}/><Text style={styles.emptyText}>No active emergencies</Text></View>
          : emergencies.map(req => (
            <Card key={req._id} style={[styles.reqCard, {borderLeftColor: req.urgencyLevel==='critical'?C.red:req.urgencyLevel==='high'?C.amberMid:C.greenMid}]}>
              <View style={styles.reqHeader}>
                <Ionicons name={req.type==='blood'?'water':'heart-circle'} size={18} color={req.type==='blood'?C.red:C.purple} />
                <View style={{flex:1, marginLeft:8}}>
                  <Text style={styles.reqCode}>{req.requestCode}</Text>
                  <Text style={styles.reqType}>{req.type==='blood'?'Blood':'Breast Milk'} {req.bloodType?`· ${req.bloodType}`:''}</Text>
                </View>
                <Badge label={req.status} color={STATUS_COLORS[req.status]||C.textSoft} />
              </View>
              <Text style={styles.reqHospital}>{req.hospitalName}</Text>
              <Text style={styles.reqSeeker}>Patient: {req.seeker?.name} · {req.seeker?.phone}</Text>
              <View style={styles.reqMeta}>
                <Text style={styles.reqMetaText}>{req.matchedDonors?.length||0} donors notified · {timeAgo(req.createdAt)}</Text>
              </View>
              {req.acceptedDonor && (
                <View style={styles.donorRow}>
                  <Ionicons name="checkmark-circle" size={16} color={C.greenMid} />
                  <Text style={styles.donorText}>Donor: {req.acceptedDonor.name} ({req.acceptedDonor.bloodType}) · {req.acceptedDonor.phone}</Text>
                </View>
              )}
            </Card>
          ))
        )}
        <View style={{height:30}} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  header: { paddingTop:52, paddingHorizontal:20, paddingBottom:20, borderBottomLeftRadius:24, borderBottomRightRadius:24 },
  headerTop: { flexDirection:'row', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 },
  headerRole: { fontSize:10, color:'rgba(255,255,255,0.7)', fontWeight:'800', letterSpacing:2 },
  headerName: { fontSize:20, fontWeight:'900', color:'#fff', marginTop:2 },
  headerDept: { fontSize:12, color:'rgba(255,255,255,0.75)', marginTop:2 },
  headerBtns: { flexDirection:'row', gap:8 },
  hBtn: { width:38, height:38, borderRadius:19, backgroundColor:'rgba(255,255,255,0.2)', justifyContent:'center', alignItems:'center' },
  statsRow: { flexDirection:'row', gap:8 },
  statCard: { flex:1, backgroundColor:'rgba(255,255,255,0.15)', borderRadius:12, padding:10, alignItems:'center' },
  statVal: { fontSize:18, fontWeight:'900', color:'#fff', marginTop:4 },
  statLabel: { fontSize:9, color:'rgba(255,255,255,0.8)', marginTop:2, textAlign:'center', fontWeight:'600' },
  tabs: { flexDirection:'row', backgroundColor:'#fff', borderBottomWidth:1, borderColor:C.border },
  tab: { flex:1, paddingVertical:12, alignItems:'center', borderBottomWidth:3, borderBottomColor:'transparent' },
  tabText: { fontSize:11, fontWeight:'700', color:C.textSoft },
  content: { padding:12, paddingBottom:30 },
  empty: { alignItems:'center', paddingTop:50 },
  emptyText: { color:C.textSoft, fontSize:15, marginTop:10 },
  aptCard: { marginBottom:6, overflow:'hidden', padding:0 },
  aptRow: { flexDirection:'row', alignItems:'center', padding:14, gap:8 },
  noTriage: { width:36, height:20, justifyContent:'center', alignItems:'center' },
  noTriageText: { color:C.textSoft, fontSize:16 },
  aptInfo: { flex:1 },
  patientName: { fontSize:14, fontWeight:'800', color:C.text },
  aptDetail: { fontSize:12, color:C.textSoft, marginTop:2 },
  aptComplaint: { fontSize:11, color:C.textMid, marginTop:2, fontStyle:'italic' },
  aptRight: { alignItems:'flex-end', gap:4 },
  flagTag: { fontSize:10, fontWeight:'800', color:C.amberMid, backgroundColor:C.amberLight, paddingHorizontal:6, paddingVertical:2, borderRadius:6 },
  expandBox: { borderTopWidth:1, borderColor:C.border, padding:14, paddingTop:12 },
  aiRow: { flexDirection:'row', justifyContent:'space-between', marginBottom:6 },
  aiLabel: { fontSize:13, fontWeight:'700', color:C.text },
  aiRisk: { fontSize:13, fontWeight:'700' },
  recBox: { flexDirection:'row', alignItems:'flex-start', gap:6, backgroundColor:C.amberLight, borderRadius:8, padding:10, marginVertical:6 },
  recText: { flex:1, fontSize:12, color:C.amber, lineHeight:18 },
  ptPhone: { fontSize:13, color:C.primaryMid, fontWeight:'600', marginTop:8 },
  actionRow: { flexDirection:'row', gap:6, marginTop:10 },
  actionBtn: { flex:1, padding:9, borderRadius:8, alignItems:'center' },
  actionBtnText: { color:'#fff', fontWeight:'700', fontSize:12 },
  riskScore: { fontSize:16, fontWeight:'900' },
  reliabilityText: { fontSize:11, color:C.textSoft, marginTop:2 },
  reqCard: { borderLeftWidth:5, marginBottom:8 },
  reqHeader: { flexDirection:'row', alignItems:'center', marginBottom:6 },
  reqCode: { fontSize:10, color:C.textSoft, fontWeight:'600' },
  reqType: { fontSize:13, fontWeight:'700', color:C.text },
  reqHospital: { fontSize:13, color:C.textMid, fontWeight:'600', marginBottom:2 },
  reqSeeker: { fontSize:12, color:C.textSoft, marginBottom:4 },
  reqMeta: { marginBottom:4 },
  reqMetaText: { fontSize:11, color:C.textSoft },
  donorRow: { flexDirection:'row', alignItems:'center', gap:6, backgroundColor:C.greenLight, borderRadius:8, padding:8, marginTop:4 },
  donorText: { flex:1, fontSize:12, color:C.green, fontWeight:'600' },
});
export default StaffDashboardScreen;
