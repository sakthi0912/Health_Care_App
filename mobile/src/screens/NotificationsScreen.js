import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GradientHeader from '../components/GradientHeader';
import { C } from '../utils/colors';
import { timeAgo } from '../utils/helpers';
import api from '../utils/api';

const TYPE_CFG = {
  emergency_alert: { icon:'alert-circle', color:C.red },
  appointment_reminder: { icon:'calendar', color:C.primaryMid },
  donor_accepted: { icon:'checkmark-circle', color:C.greenMid },
  donor_declined: { icon:'close-circle', color:C.amberMid },
  ai_flag: { icon:'analytics', color:C.purple },
  triage_update: { icon:'medkit', color:C.red },
  broadcast: { icon:'megaphone', color:C.amberMid },
  system: { icon:'information-circle', color:C.teal },
};

const NotificationsScreen = ({ navigation }) => {
  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try { const d = await api.get('/notifications'); setNotifs(d.notifications||[]); setUnread(d.unreadCount||0); } catch {}
  };
  useEffect(()=>{ load(); },[]);
  const onRefresh = async()=>{ setRefreshing(true); await load(); setRefreshing(false); };
  const markAll = async()=>{ try{ await api.put('/notifications/read-all'); load(); }catch{} };
  const markOne = async(id)=>{ try{ await api.put(`/notifications/${id}/read`); load(); }catch{} };

  return (
    <View style={{flex:1, backgroundColor:C.bg}}>
      <GradientHeader title="Notifications" onBack={()=>navigation.goBack()} />
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}/>} showsVerticalScrollIndicator={false}>
        {unread > 0 && (
          <View style={styles.topBar}>
            <Text style={styles.unreadText}>{unread} unread</Text>
            <TouchableOpacity onPress={markAll} style={styles.markAllBtn}><Text style={styles.markAllText}>Mark All Read</Text></TouchableOpacity>
          </View>
        )}
        {notifs.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={52} color={C.textSoft}/>
            <Text style={styles.emptyText}>No notifications yet</Text>
          </View>
        ) : notifs.map(n => {
          const cfg = TYPE_CFG[n.type] || TYPE_CFG.system;
          return (
            <TouchableOpacity key={n._id} onPress={()=>markOne(n._id)} style={[styles.notifCard, !n.isRead && styles.unreadCard]} activeOpacity={0.85}>
              <View style={[styles.iconBox, {backgroundColor:cfg.color+'18'}]}>
                <Ionicons name={cfg.icon} size={22} color={cfg.color} />
              </View>
              <View style={styles.notifBody}>
                <View style={styles.notifTitleRow}>
                  <Text style={styles.notifTitle} numberOfLines={1}>{n.title}</Text>
                  {!n.isRead && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.notifBody2} numberOfLines={2}>{n.body}</Text>
                <Text style={styles.notifTime}>{timeAgo(n.createdAt)}</Text>
                {n.metadata?.donorPhone && (
                  <View style={styles.donorInfo}>
                    <Ionicons name="call" size={12} color={C.greenMid} />
                    <Text style={styles.donorInfoText}>📞 {n.metadata.donorPhone}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
        <View style={{height:30}} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  topBar: { flexDirection:'row', justifyContent:'space-between', alignItems:'center', backgroundColor:'#fff', paddingHorizontal:16, paddingVertical:12, borderBottomWidth:1, borderColor:C.border },
  unreadText: { fontSize:14, fontWeight:'700', color:C.text },
  markAllBtn: { backgroundColor:C.primaryBg, paddingHorizontal:12, paddingVertical:6, borderRadius:8 },
  markAllText: { color:C.primaryMid, fontSize:12, fontWeight:'700' },
  empty: { alignItems:'center', paddingTop:80 },
  emptyText: { color:C.textSoft, fontSize:15, marginTop:12 },
  notifCard: { flexDirection:'row', backgroundColor:'#fff', padding:14, borderBottomWidth:1, borderColor:C.border },
  unreadCard: { backgroundColor:C.primaryBg+'50' },
  iconBox: { width:44, height:44, borderRadius:22, justifyContent:'center', alignItems:'center', marginRight:12, flexShrink:0 },
  notifBody: { flex:1 },
  notifTitleRow: { flexDirection:'row', alignItems:'center', justifyContent:'space-between' },
  notifTitle: { fontSize:14, fontWeight:'700', color:C.text, flex:1, marginRight:8 },
  unreadDot: { width:8, height:8, borderRadius:4, backgroundColor:C.primaryMid },
  notifBody2: { fontSize:13, color:C.textMid, marginTop:3, lineHeight:19 },
  notifTime: { fontSize:11, color:C.textSoft, marginTop:4 },
  donorInfo: { flexDirection:'row', alignItems:'center', gap:4, marginTop:6, backgroundColor:C.greenLight, padding:6, borderRadius:6 },
  donorInfoText: { fontSize:12, color:C.green, fontWeight:'600' },
});
export default NotificationsScreen;
