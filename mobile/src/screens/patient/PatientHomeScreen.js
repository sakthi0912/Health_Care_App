import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import { C, STATUS_COLORS } from '../../utils/colors';
import { friendlyDate, getInitials } from '../../utils/helpers';
import api from '../../utils/api';

const PatientHomeScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState({ total:0, upcoming:0, completed:0, noShows:0 });
  const [unreadCount, setUnreadCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [announcement, setAnnouncement] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [aptRes, notifRes] = await Promise.all([
        api.get('/appointments/mine?limit=5'),
        api.get('/notifications/unread-count'),
      ]);
      const apts = aptRes.appointments || [];
      setAppointments(apts);
      setUnreadCount(notifRes.count || 0);
      setStats({
        total: user?.totalAppointments || 0,
        upcoming: apts.filter(a => ['scheduled','confirmed'].includes(a.status)).length,
        completed: apts.filter(a => a.status === 'completed').length,
        noShows: user?.noShowCount || 0,
      });
    } catch {}
  }, [user]);

  useEffect(() => {
    loadData();
    const socket = getSocket();
    if (socket) {
      socket.on('appointment:status_changed', loadData);
      socket.on('system:announcement', (data) => setAnnouncement(data));
      socket.on('notification:new', () => setUnreadCount(p => p + 1));
    }
    return () => {
      if (socket) {
        socket.off('appointment:status_changed', loadData);
        socket.off('system:announcement');
        socket.off('notification:new');
      }
    };
  }, [loadData]);

  const onRefresh = async () => { setRefreshing(true); await loadData(); setRefreshing(false); };

  const QUICK = [
    { icon:'calendar-plus', label:'Book\nAppointment', nav:'BookAppointment', grad:['#0B3D91','#1557C0'] },
    { icon:'mic-circle', label:'Voice\nBooking', nav:'VoiceBooking', grad:['#5B21B6','#7C3AED'] },
    { icon:'water', label:'Emergency\nDonor', nav:'EmergencyRequest', grad:['#C0392B','#E74C3C'] },
    { icon:'document-text', label:'My Records', nav:'MyAppointments', grad:['#0E7490','#0891B2'] },
  ];

  const attendanceRate = user?.totalAppointments > 0
    ? Math.round((user.attendedCount / user.totalAppointments) * 100) : 100;

  return (
    <ScrollView style={styles.screen} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primaryMid} />} showsVerticalScrollIndicator={false}>
      {/* Top banner */}
      <LinearGradient colors={['#0B3D91','#1A5DB5']} style={styles.banner}>
        <View style={styles.bannerTop}>
          <View>
            <Text style={styles.greet}>Hello, {user?.name?.split(' ')[0]} 👋</Text>
            <Text style={styles.greetSub}>Your health dashboard</Text>
          </View>
          <View style={styles.bannerActions}>
            <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={styles.headerBtn}>
              <Ionicons name="notifications" size={22} color="#fff" />
              {unreadCount > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text></View>}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.avatarBtn}>
              <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Attendance card inside banner */}
        <View style={styles.attendCard}>
          <View style={styles.attendItem}>
            <Text style={styles.attendVal}>{user?.totalAppointments || 0}</Text>
            <Text style={styles.attendLabel}>Total</Text>
          </View>
          <View style={styles.attendDivider} />
          <View style={styles.attendItem}>
            <Text style={styles.attendVal}>{user?.attendedCount || 0}</Text>
            <Text style={styles.attendLabel}>Attended</Text>
          </View>
          <View style={styles.attendDivider} />
          <View style={styles.attendItem}>
            <Text style={styles.attendVal}>{user?.noShowCount || 0}</Text>
            <Text style={styles.attendLabel}>Missed</Text>
          </View>
          <View style={styles.attendDivider} />
          <View style={styles.attendItem}>
            <Text style={[styles.attendVal, {color: attendanceRate >= 80 ? '#4ADE80' : '#FCD34D'}]}>{attendanceRate}%</Text>
            <Text style={styles.attendLabel}>Rate</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Announcement */}
      {announcement && (
        <TouchableOpacity style={styles.announceBanner} onPress={() => setAnnouncement(null)}>
          <Ionicons name="megaphone" size={18} color={C.amber} />
          <Text style={styles.announceText} numberOfLines={2}>{announcement.title}: {announcement.message}</Text>
          <Ionicons name="close" size={16} color={C.textSoft} />
        </TouchableOpacity>
      )}

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickGrid}>
          {QUICK.map(q => (
            <TouchableOpacity key={q.nav} style={styles.quickCard} onPress={() => navigation.navigate(q.nav)} activeOpacity={0.85}>
              <LinearGradient colors={q.grad} style={styles.quickGrad}>
                <Ionicons name={q.icon} size={28} color="#fff" />
              </LinearGradient>
              <Text style={styles.quickLabel}>{q.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Recent Appointments */}
      <View style={styles.section}>
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Recent Appointments</Text>
          <TouchableOpacity onPress={() => navigation.navigate('MyAppointments')}>
            <Text style={styles.viewAll}>View All →</Text>
          </TouchableOpacity>
        </View>

        {appointments.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="calendar-outline" size={40} color={C.textSoft} />
            <Text style={styles.emptyText}>No appointments yet</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('BookAppointment')}>
              <Text style={styles.emptyBtnText}>Book your first appointment</Text>
            </TouchableOpacity>
          </Card>
        ) : appointments.map(apt => {
          const color = STATUS_COLORS[apt.status] || C.textSoft;
          return (
            <Card key={apt._id} style={styles.aptCard}>
              <View style={styles.aptRow}>
                <View style={[styles.aptDot, {backgroundColor: color}]} />
                <View style={styles.aptMeta}>
                  <Text style={styles.aptDoctor}>Dr. {apt.doctorName}</Text>
                  <Text style={styles.aptDept}>{apt.department} · {friendlyDate(apt.appointmentDate)}</Text>
                </View>
                <Badge label={apt.status.replace('_',' ')} color={color} />
              </View>
              {apt.aiPrediction?.reliabilityScore != null && (
                <View style={styles.aiPill}>
                  <Ionicons name="analytics" size={13} color={C.purple} />
                  <Text style={styles.aiPillText}>AI Reliability: {apt.aiPrediction.reliabilityScore}%</Text>
                  {apt.aiPrediction.isFlagged && <View style={styles.flagDot}><Text style={styles.flagDotText}>⚠ Flagged</Text></View>}
                </View>
              )}
              {apt.triage?.triageCode && apt.triage.triageCode !== '' && (
                <View style={styles.triagePill}>
                  <Text style={styles.triagePillText}>🔔 Triage: {apt.triage.triageCode} · {apt.triage.label?.split('—')[0]?.trim()}</Text>
                </View>
              )}
            </Card>
          );
        })}
      </View>

      {/* Emergency Banner */}
      <TouchableOpacity onPress={() => navigation.navigate('EmergencyRequest')} activeOpacity={0.88}>
        <LinearGradient colors={['#C0392B','#922B21']} style={styles.emergBanner}>
          <Ionicons name="alert-circle" size={26} color="#fff" />
          <View style={{flex:1, marginLeft:12}}>
            <Text style={styles.emergTitle}>Need Emergency Blood or Breast Milk?</Text>
            <Text style={styles.emergSub}>AI matches nearest compatible donors in under 2 minutes</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>

      <View style={{height:24}} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex:1, backgroundColor:C.bg },
  banner: { paddingTop:52, paddingHorizontal:20, paddingBottom:20, borderBottomLeftRadius:24, borderBottomRightRadius:24 },
  bannerTop: { flexDirection:'row', justifyContent:'space-between', alignItems:'flex-start', marginBottom:18 },
  greet: { fontSize:22, fontWeight:'900', color:'#fff' },
  greetSub: { fontSize:13, color:'rgba(255,255,255,0.7)', marginTop:3 },
  bannerActions: { flexDirection:'row', alignItems:'center', gap:10 },
  headerBtn: { width:40, height:40, borderRadius:20, backgroundColor:'rgba(255,255,255,0.2)', justifyContent:'center', alignItems:'center' },
  badge: { position:'absolute', top:-4, right:-4, backgroundColor:C.redMid, borderRadius:8, minWidth:16, height:16, justifyContent:'center', alignItems:'center', paddingHorizontal:3 },
  badgeText: { color:'#fff', fontSize:9, fontWeight:'800' },
  avatarBtn: { width:40, height:40, borderRadius:20, backgroundColor:'rgba(255,255,255,0.25)', justifyContent:'center', alignItems:'center' },
  avatarText: { color:'#fff', fontSize:14, fontWeight:'800' },
  attendCard: { flexDirection:'row', backgroundColor:'rgba(255,255,255,0.15)', borderRadius:14, padding:14, justifyContent:'space-around' },
  attendItem: { alignItems:'center' },
  attendVal: { fontSize:20, fontWeight:'900', color:'#fff' },
  attendLabel: { fontSize:10, color:'rgba(255,255,255,0.75)', marginTop:2, fontWeight:'500' },
  attendDivider: { width:1, backgroundColor:'rgba(255,255,255,0.2)' },
  announceBanner: { flexDirection:'row', alignItems:'center', backgroundColor:C.amberLight, margin:14, marginBottom:0, padding:12, borderRadius:12, gap:8, borderLeftWidth:4, borderLeftColor:C.amberMid },
  announceText: { flex:1, fontSize:13, color:C.amber, fontWeight:'500' },
  section: { padding:16, paddingBottom:4 },
  sectionTitle: { fontSize:17, fontWeight:'800', color:C.text, marginBottom:12 },
  sectionRow: { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:12 },
  viewAll: { fontSize:14, color:C.primaryMid, fontWeight:'600' },
  quickGrid: { flexDirection:'row', flexWrap:'wrap', gap:10 },
  quickCard: { width:'47%', alignItems:'center', backgroundColor:'#fff', borderRadius:16, paddingVertical:16, borderWidth:1, borderColor:C.border, elevation:2, shadowColor:'#000', shadowOffset:{width:0,height:1}, shadowOpacity:0.05, shadowRadius:4 },
  quickGrad: { width:56, height:56, borderRadius:28, justifyContent:'center', alignItems:'center', marginBottom:10 },
  quickLabel: { fontSize:12, fontWeight:'700', color:C.text, textAlign:'center', lineHeight:17 },
  emptyCard: { alignItems:'center', paddingVertical:30 },
  emptyText: { color:C.textSoft, fontSize:15, marginTop:10 },
  emptyBtn: { marginTop:14, backgroundColor:C.primaryBg, paddingHorizontal:20, paddingVertical:10, borderRadius:20 },
  emptyBtnText: { color:C.primaryMid, fontWeight:'700', fontSize:13 },
  aptCard: { marginBottom:4 },
  aptRow: { flexDirection:'row', alignItems:'center', marginBottom:6 },
  aptDot: { width:10, height:10, borderRadius:5, marginRight:10, flexShrink:0 },
  aptMeta: { flex:1 },
  aptDoctor: { fontSize:15, fontWeight:'700', color:C.text },
  aptDept: { fontSize:12, color:C.textSoft, marginTop:2 },
  aiPill: { flexDirection:'row', alignItems:'center', backgroundColor:C.purpleLight, borderRadius:8, paddingHorizontal:10, paddingVertical:5, gap:5 },
  aiPillText: { fontSize:12, color:C.purple, fontWeight:'600', flex:1 },
  flagDot: { backgroundColor:'#FEF3C7', paddingHorizontal:6, paddingVertical:2, borderRadius:6 },
  flagDotText: { fontSize:10, color:C.amberMid, fontWeight:'700' },
  triagePill: { marginTop:5, backgroundColor:'#FFF5F5', borderRadius:8, paddingHorizontal:10, paddingVertical:4 },
  triagePillText: { fontSize:11, color:C.red, fontWeight:'600' },
  emergBanner: { marginHorizontal:16, marginTop:8, borderRadius:18, padding:18, flexDirection:'row', alignItems:'center' },
  emergTitle: { color:'#fff', fontWeight:'800', fontSize:15 },
  emergSub: { color:'rgba(255,255,255,0.8)', fontSize:12, marginTop:3 },
});
export default PatientHomeScreen;
