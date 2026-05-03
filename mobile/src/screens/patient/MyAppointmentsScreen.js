import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GradientHeader from '../../components/GradientHeader';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import ShapChart from '../../components/ShapChart';
import TriageBadge from '../../components/TriageBadge';
import { C, STATUS_COLORS } from '../../utils/colors';
import { formatDate, friendlyDate } from '../../utils/helpers';
import api from '../../utils/api';

const FILTERS = ['All','scheduled','confirmed','completed','cancelled','no_show'];

const MyAppointmentsScreen = ({ navigation }) => {
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState({});

  const load = useCallback(async () => {
    try {
      const data = await api.get('/appointments/mine?limit=50');
      setAppointments(data.appointments || []);
    } catch {}
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const cancelApt = (id) => {
    Alert.alert('Cancel Appointment', 'Are you sure you want to cancel?', [
      { text: 'No' },
      { text: 'Yes, Cancel', style: 'destructive', onPress: async () => {
        try { await api.delete(`/appointments/${id}`, { data: { reason: 'Cancelled by patient' } }); load(); }
        catch (err) { Alert.alert('Error', err.message); }
      }}
    ]);
  };

  const toggle = (id) => setExpanded(p => ({ ...p, [id]: !p[id] }));

  const filtered = filter === 'All' ? appointments : appointments.filter(a => a.status === filter);

  return (
    <View style={{ flex:1, backgroundColor:C.bg }}>
      <GradientHeader title="My Appointments" onBack={() => navigation.goBack()} rightIcon="add-circle-outline" onRightPress={() => navigation.navigate('BookAppointment')} />

      {/* Filter tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar} contentContainerStyle={styles.filterContent}>
        {FILTERS.map(f => (
          <TouchableOpacity key={f} style={[styles.filterTab, filter===f && styles.filterActive]} onPress={() => setFilter(f)}>
            <Text style={[styles.filterText, filter===f && styles.filterTextActive]}>{f.replace('_',' ').replace(/^\w/,c=>c.toUpperCase())}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="calendar-outline" size={52} color={C.textSoft} />
            <Text style={styles.emptyText}>No {filter !== 'All' ? filter.replace('_',' ') : ''} appointments</Text>
          </View>
        ) : filtered.map(apt => {
          const color = STATUS_COLORS[apt.status] || C.textSoft;
          const isExpanded = expanded[apt._id];
          return (
            <Card key={apt._id} style={styles.aptCard}>
              <TouchableOpacity onPress={() => toggle(apt._id)} activeOpacity={0.85}>
                <View style={styles.aptTop}>
                  <View style={[styles.statusBar, {backgroundColor: color}]} />
                  <View style={styles.aptMain}>
                    <View style={styles.aptHeader}>
                      <Text style={styles.doctorName}>Dr. {apt.doctorName}</Text>
                      <Badge label={apt.status.replace('_',' ')} color={color} />
                    </View>
                    <Text style={styles.aptDept}>{apt.department} {apt.hospital ? `· ${apt.hospital}` : ''}</Text>
                    <View style={styles.aptMetaRow}>
                      <Ionicons name="calendar" size={13} color={C.textSoft} />
                      <Text style={styles.aptMetaText}>{friendlyDate(apt.appointmentDate)}</Text>
                      <Ionicons name="time" size={13} color={C.textSoft} style={{marginLeft:10}} />
                      <Text style={styles.aptMetaText}>{apt.timeSlot}</Text>
                    </View>
                    {/* AI + Triage mini-pills */}
                    <View style={styles.pillsRow}>
                      {apt.aiPrediction?.reliabilityScore != null && (
                        <View style={styles.aiMiniPill}>
                          <Text style={styles.aiMiniText}>🤖 {apt.aiPrediction.reliabilityScore}% reliable</Text>
                          {apt.aiPrediction.isFlagged && <Text style={styles.flagMini}> ⚠</Text>}
                        </View>
                      )}
                      {apt.triage?.triageCode ? <TriageBadge code={apt.triage.triageCode} /> : null}
                    </View>
                  </View>
                  <Ionicons name={isExpanded?'chevron-up':'chevron-down'} size={18} color={C.textSoft} />
                </View>
              </TouchableOpacity>

              {/* Expanded details */}
              {isExpanded && (
                <View style={styles.expandedBox}>
                  {apt.chiefComplaint ? <Text style={styles.complaint}><Text style={{fontWeight:'700'}}>Complaint: </Text>{apt.chiefComplaint}</Text> : null}
                  {apt.triage?.triageCode && (
                    <View style={styles.triageExpanded}>
                      <TriageBadge code={apt.triage.triageCode} label={apt.triage.label} large />
                    </View>
                  )}
                  {apt.aiPrediction?.shapValues && Object.keys(apt.aiPrediction.shapValues).length > 0 && (
                    <ShapChart shapValues={apt.aiPrediction.shapValues} />
                  )}
                  {apt.aiPrediction?.recommendation ? (
                    <View style={styles.recBox}>
                      <Ionicons name="bulb-outline" size={14} color={C.amber} />
                      <Text style={styles.recText}>{apt.aiPrediction.recommendation}</Text>
                    </View>
                  ) : null}
                  {apt.prescription ? <Text style={styles.prescription}><Text style={{fontWeight:'700'}}>Prescription: </Text>{apt.prescription}</Text> : null}
                  {apt.staffNotes ? <Text style={styles.staffNotes}><Text style={{fontWeight:'700'}}>Doctor Notes: </Text>{apt.staffNotes}</Text> : null}
                  {['scheduled','confirmed'].includes(apt.status) && (
                    <TouchableOpacity style={styles.cancelBtn} onPress={() => cancelApt(apt._id)}>
                      <Ionicons name="close-circle-outline" size={16} color={C.red} />
                      <Text style={styles.cancelText}>Cancel Appointment</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </Card>
          );
        })}
        <View style={{height:30}} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  filterBar: { backgroundColor:'#fff', borderBottomWidth:1, borderColor:C.border },
  filterContent: { paddingHorizontal:12, paddingVertical:10, gap:8 },
  filterTab: { paddingHorizontal:16, paddingVertical:7, borderRadius:20, backgroundColor:C.bg },
  filterActive: { backgroundColor:C.primaryMid },
  filterText: { fontSize:13, fontWeight:'600', color:C.textMid },
  filterTextActive: { color:'#fff' },
  content: { padding:12, paddingBottom:30 },
  empty: { alignItems:'center', paddingTop:60 },
  emptyText: { color:C.textSoft, fontSize:15, marginTop:10 },
  aptCard: { marginBottom:6, padding:0, overflow:'hidden' },
  aptTop: { flexDirection:'row', alignItems:'flex-start', padding:14 },
  statusBar: { width:4, borderRadius:2, alignSelf:'stretch', marginRight:12, flexShrink:0 },
  aptMain: { flex:1 },
  aptHeader: { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:4 },
  doctorName: { fontSize:15, fontWeight:'800', color:C.text, flex:1, marginRight:8 },
  aptDept: { fontSize:12, color:C.textSoft, marginBottom:5 },
  aptMetaRow: { flexDirection:'row', alignItems:'center', marginBottom:6 },
  aptMetaText: { fontSize:12, color:C.textSoft, marginLeft:4 },
  pillsRow: { flexDirection:'row', gap:6, flexWrap:'wrap' },
  aiMiniPill: { flexDirection:'row', backgroundColor:C.purpleLight, paddingHorizontal:8, paddingVertical:3, borderRadius:8 },
  aiMiniText: { fontSize:11, color:C.purple, fontWeight:'600' },
  flagMini: { fontSize:11, color:C.amberMid },
  expandedBox: { borderTopWidth:1, borderColor:C.border, padding:14, paddingTop:12 },
  complaint: { fontSize:13, color:C.textMid, marginBottom:10, lineHeight:20 },
  triageExpanded: { marginBottom:10 },
  recBox: { flexDirection:'row', alignItems:'flex-start', gap:6, backgroundColor:C.amberLight, borderRadius:10, padding:10, marginTop:10 },
  recText: { flex:1, fontSize:12, color:C.amber, lineHeight:18 },
  prescription: { fontSize:13, color:C.textMid, marginTop:8, lineHeight:20, backgroundColor:C.greenLight, padding:10, borderRadius:8 },
  staffNotes: { fontSize:13, color:C.textMid, marginTop:6, lineHeight:20 },
  cancelBtn: { flexDirection:'row', alignItems:'center', gap:6, marginTop:12, paddingTop:12, borderTopWidth:1, borderColor:C.border },
  cancelText: { color:C.red, fontWeight:'700', fontSize:13 },
});
export default MyAppointmentsScreen;
