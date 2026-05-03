import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, Alert, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import PrimaryButton from '../../components/PrimaryButton';
import { C } from '../../utils/colors';
import { timeAgo } from '../../utils/helpers';
import api from '../../utils/api';

const ROLE_COLORS = { patient:C.primaryMid, donor:C.red, staff:C.teal, admin:C.amberMid };

const AdminDashboardScreen = ({ navigation }) => {
  const { logout } = useAuth();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastRole, setBroadcastRole] = useState('patient');
  const [broadcasting, setBroadcasting] = useState(false);

  const load = async () => {
    try {
      const [stRes, usRes] = await Promise.all([api.get('/admin/stats'), api.get('/admin/users?limit=100')]);
      setStats(stRes.stats||{}); setUsers(usRes.users||[]);
    } catch {}
  };
  useEffect(()=>{ load(); },[]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const verifyUser = (id, name) => Alert.alert('Verify User',`Verify ${name}?`,[
    {text:'Cancel'},{text:'Verify', onPress: async()=>{ try{ await api.put(`/admin/users/${id}/verify`); load(); }catch{} }}
  ]);
  const deleteUser = (id, name) => Alert.alert('Delete User',`Delete ${name}? Cannot be undone.`,[
    {text:'Cancel'},{text:'Delete',style:'destructive', onPress: async()=>{ try{ await api.delete(`/admin/users/${id}`); load(); }catch{} }}
  ]);
  const banUser = (id, name, banned) => Alert.alert(banned?'Unban':'Ban',`${banned?'Unban':'Ban'} ${name}?`,[
    {text:'Cancel'},{text:'Confirm', onPress: async()=>{ try{ await api.put(`/admin/users/${id}/ban`,{ban:!banned}); load(); }catch{} }}
  ]);

  const sendBroadcast = async () => {
    if (!broadcastMsg.trim()) return;
    setBroadcasting(true);
    try {
      const res = await api.post('/admin/broadcast', { title:'System Announcement', message:broadcastMsg, targetRole:broadcastRole });
      Alert.alert('Sent!', `Broadcast delivered to ${res.sentTo} users`);
      setBroadcastMsg('');
    } catch(err){ Alert.alert('Error',err.message); }
    finally { setBroadcasting(false); }
  };

  const filtered = users.filter(u =>
    (!roleFilter || u.role===roleFilter) &&
    (!search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))
  );

  const OVERVIEW_ITEMS = [
    {icon:'people',        val:stats.totalUsers||0,         label:'Total Users',    color:C.primaryMid},
    {icon:'person',        val:stats.totalPatients||0,      label:'Patients',       color:C.teal},
    {icon:'heart',         val:stats.totalDonors||0,        label:'Donors',         color:C.red},
    {icon:'medical',       val:stats.totalStaff||0,         label:'Staff',          color:C.amberMid},
    {icon:'calendar',      val:stats.totalAppointments||0,  label:'Appointments',   color:C.purple},
    {icon:'alert-circle',  val:stats.totalEmergencies||0,   label:'Emergencies',    color:C.red},
    {icon:'checkmark-done',val:stats.fulfilledEmergencies||0,label:'Fulfilled',     color:C.greenMid},
    {icon:'warning',       val:stats.flaggedApts||0,        label:'AI Flagged',     color:C.amberMid},
  ];

  return (
    <View style={{flex:1, backgroundColor:C.bg}}>
      <LinearGradient colors={['#B45309','#D97706']} style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerRole}>ADMIN PANEL</Text>
            <Text style={styles.headerTitle}>System Management</Text>
          </View>
          <View style={styles.headerBtns}>
            <TouchableOpacity onPress={()=>navigation.navigate('Notifications')} style={styles.hBtn}><Ionicons name="notifications" size={22} color="#fff" /></TouchableOpacity>
            <TouchableOpacity onPress={()=>Alert.alert('Logout','',[ {text:'Cancel'},{text:'Logout',onPress:logout}])} style={styles.hBtn}><Ionicons name="log-out-outline" size={22} color="#fff" /></TouchableOpacity>
          </View>
        </View>
        <View style={styles.liveRow}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>{stats.onlineUsers||0} users online · No-show rate: {stats.noShowRate||0}% · Fulfillment: {stats.fulfillmentRate||0}%</Text>
        </View>
      </LinearGradient>

      <View style={styles.tabs}>
        {[['overview','Overview'],['users','Users'],['broadcast','Broadcast']].map(([t,l])=>(
          <TouchableOpacity key={t} style={[styles.tab, tab===t&&styles.tabActive]} onPress={()=>setTab(t)}>
            <Text style={[styles.tabText, tab===t&&styles.tabTextActive]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}/>} showsVerticalScrollIndicator={false}>

        {tab==='overview' && (
          <>
            <View style={styles.statsGrid}>
              {OVERVIEW_ITEMS.map(s=>(
                <View key={s.label} style={[styles.statCard, {borderTopColor:s.color}]}>
                  <Ionicons name={s.icon} size={18} color={s.color} />
                  <Text style={[styles.statVal, {color:s.color}]}>{s.val}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </View>
              ))}
            </View>
            <Card>
              <Text style={styles.sectionTitle}>System Capabilities</Text>
              {[
                ['analytics','No-Show Prediction','Random Forest · 85% accuracy · SHAP explainability',C.purple],
                ['git-network','Donor Matching','Geospatial 2dsphere · Composite score · <2min',C.teal],
                ['mic','Voice Booking','Tamil + English · NLP extraction · Auto-fill',C.primaryMid],
                ['medkit','NLP Triage','5-tier ESI · RED/ORANGE/YELLOW/GREEN/BLUE',C.red],
                ['radio','Real-time','Socket.io WebSocket · Live donor alerts · GPS tracking',C.greenMid],
              ].map(([icon,title,desc,color])=>(
                <View key={title} style={styles.capRow}>
                  <View style={[styles.capIcon, {backgroundColor:color+'18'}]}><Ionicons name={icon} size={16} color={color} /></View>
                  <View style={{flex:1}}>
                    <Text style={styles.capTitle}>{title}</Text>
                    <Text style={styles.capDesc}>{desc}</Text>
                  </View>
                </View>
              ))}
            </Card>
          </>
        )}

        {tab==='users' && (
          <>
            {/* Search & filter */}
            <View style={styles.searchRow}>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={16} color={C.textSoft} />
                <TextInput style={styles.searchInput} placeholder="Search name, email..." placeholderTextColor={C.textSoft} value={search} onChangeText={setSearch} />
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.roleFilterRow}>
              {['','patient','donor','staff','admin'].map(r=>(
                <TouchableOpacity key={r} style={[styles.roleFilter, roleFilter===r&&{backgroundColor:ROLE_COLORS[r]||C.primaryMid}]} onPress={()=>setRoleFilter(r)}>
                  <Text style={[styles.roleFilterText, roleFilter===r&&{color:'#fff'}]}>{r||'All'}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={styles.countText}>{filtered.length} users</Text>
            {filtered.map(u=>(
              <Card key={u._id} style={styles.userCard}>
                <View style={styles.userTop}>
                  <View style={[styles.userAvatar, {backgroundColor:(ROLE_COLORS[u.role]||C.primaryMid)+'20'}]}>
                    <Text style={[styles.userInitial, {color:ROLE_COLORS[u.role]||C.primaryMid}]}>{u.name?.charAt(0)?.toUpperCase()}</Text>
                  </View>
                  <View style={{flex:1}}>
                    <View style={styles.userNameRow}>
                      <Text style={styles.userName} numberOfLines={1}>{u.name}</Text>
                      {u.isVerified && <Ionicons name="shield-checkmark" size={14} color={C.greenMid} />}
                      {u.isBanned && <Ionicons name="ban" size={14} color={C.red} />}
                    </View>
                    <Text style={styles.userEmail} numberOfLines={1}>{u.email}</Text>
                    <View style={styles.userMeta}>
                      <Badge label={u.role} color={ROLE_COLORS[u.role]||C.primaryMid} />
                      {u.bloodType&&u.bloodType!=='unknown' && <Text style={styles.bloodType}>🩸 {u.bloodType}</Text>}
                    </View>
                  </View>
                </View>
                <View style={styles.userActions}>
                  {!u.isVerified && <TouchableOpacity style={styles.actionChip} onPress={()=>verifyUser(u._id,u.name)}><Ionicons name="shield-checkmark-outline" size={13} color={C.greenMid}/><Text style={[styles.actionChipText,{color:C.greenMid}]}>Verify</Text></TouchableOpacity>}
                  <TouchableOpacity style={styles.actionChip} onPress={()=>banUser(u._id,u.name,u.isBanned)}><Ionicons name={u.isBanned?'lock-open-outline':'ban'} size={13} color={u.isBanned?C.greenMid:C.amberMid}/><Text style={[styles.actionChipText,{color:u.isBanned?C.greenMid:C.amberMid}]}>{u.isBanned?'Unban':'Ban'}</Text></TouchableOpacity>
                  <TouchableOpacity style={styles.actionChip} onPress={()=>deleteUser(u._id,u.name)}><Ionicons name="trash-outline" size={13} color={C.red}/><Text style={[styles.actionChipText,{color:C.red}]}>Delete</Text></TouchableOpacity>
                </View>
              </Card>
            ))}
          </>
        )}

        {tab==='broadcast' && (
          <Card>
            <Text style={styles.sectionTitle}>Send Announcement</Text>
            <Text style={styles.broadLabel}>Target Role</Text>
            <View style={styles.chipRow}>
              {['patient','donor','staff','admin'].map(r=>(
                <TouchableOpacity key={r} style={[styles.chip, broadcastRole===r&&{backgroundColor:ROLE_COLORS[r],borderColor:ROLE_COLORS[r]}]} onPress={()=>setBroadcastRole(r)}>
                  <Text style={[styles.chipText, broadcastRole===r&&{color:'#fff'}]}>{r.charAt(0).toUpperCase()+r.slice(1)}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.broadLabel}>Message</Text>
            <TextInput style={styles.broadInput} placeholder="Type your announcement..." placeholderTextColor={C.textSoft} value={broadcastMsg} onChangeText={setBroadcastMsg} multiline numberOfLines={4} textAlignVertical="top" />
            <PrimaryButton title="Send Broadcast" onPress={sendBroadcast} loading={broadcasting} style={{marginTop:12}} />
            <Text style={styles.broadHint}>This will send a real-time notification to all {broadcastRole} accounts and show a banner in their app.</Text>
          </Card>
        )}
        <View style={{height:30}} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  header: { paddingTop:52, paddingHorizontal:20, paddingBottom:20, borderBottomLeftRadius:24, borderBottomRightRadius:24 },
  headerTop: { flexDirection:'row', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 },
  headerRole: { fontSize:10, color:'rgba(255,255,255,0.8)', fontWeight:'800', letterSpacing:2 },
  headerTitle: { fontSize:22, fontWeight:'900', color:'#fff', marginTop:2 },
  headerBtns: { flexDirection:'row', gap:8 },
  hBtn: { width:38, height:38, borderRadius:19, backgroundColor:'rgba(255,255,255,0.2)', justifyContent:'center', alignItems:'center' },
  liveRow: { flexDirection:'row', alignItems:'center', gap:6 },
  liveDot: { width:8, height:8, borderRadius:4, backgroundColor:'#4ADE80' },
  liveText: { fontSize:11, color:'rgba(255,255,255,0.85)', fontWeight:'500' },
  tabs: { flexDirection:'row', backgroundColor:'#fff', borderBottomWidth:1, borderColor:C.border },
  tab: { flex:1, paddingVertical:13, alignItems:'center', borderBottomWidth:3, borderBottomColor:'transparent' },
  tabActive: { borderBottomColor:C.amberMid },
  tabText: { fontSize:13, fontWeight:'600', color:C.textSoft },
  tabTextActive: { color:C.amberMid },
  content: { padding:12, paddingBottom:30 },
  statsGrid: { flexDirection:'row', flexWrap:'wrap', gap:6, marginBottom:6 },
  statCard: { width:'23%', backgroundColor:'#fff', borderRadius:10, padding:10, alignItems:'center', borderTopWidth:3, elevation:2, shadowColor:'#000', shadowOffset:{width:0,height:1}, shadowOpacity:0.06, shadowRadius:3, borderWidth:1, borderColor:C.border },
  statVal: { fontSize:18, fontWeight:'900', marginTop:4 },
  statLabel: { fontSize:9, color:C.textSoft, marginTop:2, textAlign:'center', fontWeight:'600' },
  sectionTitle: { fontSize:15, fontWeight:'800', color:C.text, marginBottom:14 },
  capRow: { flexDirection:'row', alignItems:'flex-start', marginBottom:12, gap:10 },
  capIcon: { width:34, height:34, borderRadius:17, justifyContent:'center', alignItems:'center', flexShrink:0 },
  capTitle: { fontSize:13, fontWeight:'700', color:C.text },
  capDesc: { fontSize:11, color:C.textSoft, marginTop:2, lineHeight:17 },
  searchRow: { marginBottom:8 },
  searchBox: { flexDirection:'row', alignItems:'center', backgroundColor:'#fff', borderRadius:12, borderWidth:1, borderColor:C.border, paddingHorizontal:12, paddingVertical:10, gap:8 },
  searchInput: { flex:1, fontSize:14, color:C.text },
  roleFilterRow: { marginBottom:10 },
  roleFilter: { paddingHorizontal:14, paddingVertical:7, borderRadius:20, backgroundColor:C.bg, marginRight:8, borderWidth:1, borderColor:C.border },
  roleFilterText: { fontSize:12, fontWeight:'700', color:C.textMid },
  countText: { fontSize:12, color:C.textSoft, marginBottom:8 },
  userCard: { marginBottom:8 },
  userTop: { flexDirection:'row', alignItems:'center', gap:12, marginBottom:10 },
  userAvatar: { width:44, height:44, borderRadius:22, justifyContent:'center', alignItems:'center', flexShrink:0 },
  userInitial: { fontSize:18, fontWeight:'900' },
  userNameRow: { flexDirection:'row', alignItems:'center', gap:4 },
  userName: { fontSize:14, fontWeight:'800', color:C.text, flex:1 },
  userEmail: { fontSize:12, color:C.textSoft, marginTop:2 },
  userMeta: { flexDirection:'row', alignItems:'center', gap:8, marginTop:5 },
  bloodType: { fontSize:12, fontWeight:'700', color:C.red },
  userActions: { flexDirection:'row', gap:6, borderTopWidth:1, borderColor:C.border, paddingTop:10 },
  actionChip: { flexDirection:'row', alignItems:'center', gap:4, paddingHorizontal:10, paddingVertical:6, borderRadius:8, backgroundColor:C.bg, borderWidth:1, borderColor:C.border },
  actionChipText: { fontSize:11, fontWeight:'700' },
  broadLabel: { fontSize:13, fontWeight:'700', color:C.textMid, marginBottom:8 },
  chipRow: { flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:14 },
  chip: { paddingHorizontal:14, paddingVertical:8, borderRadius:20, borderWidth:1.5, borderColor:C.border, backgroundColor:C.bg },
  chipText: { fontSize:13, fontWeight:'600', color:C.textMid },
  broadInput: { backgroundColor:C.bg, borderRadius:12, borderWidth:1.5, borderColor:C.border, padding:12, fontSize:14, color:C.text, minHeight:100 },
  broadHint: { fontSize:12, color:C.textSoft, marginTop:10, lineHeight:18 },
});
export default AdminDashboardScreen;
