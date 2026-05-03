import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';
import FormInput from '../components/FormInput';
import PrimaryButton from '../components/PrimaryButton';
import Card from '../components/Card';
import { C } from '../utils/colors';
import { getInitials } from '../utils/helpers';
import api from '../utils/api';

const ROLE_GRAD = { patient:['#0B3D91','#1557C0'], donor:['#C0392B','#E74C3C'], staff:['#0E7490','#0891B2'], admin:['#B45309','#D97706'] };

const ProfileScreen = ({ navigation }) => {
  const { user, logout, updateUser, refreshUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name:user?.name||'', phone:user?.phone||'', address:user?.address||'', age:String(user?.age||'') });
  const [saving, setSaving] = useState(false);

  const saveProfile = async () => {
    setSaving(true);
    try {
      const res = await api.put('/auth/profile', { ...form, age: parseInt(form.age)||undefined });
      updateUser(res.user);
      setEditing(false);
      Alert.alert('Saved!', 'Profile updated successfully');
    } catch(err){ Alert.alert('Error', err.message); }
    finally { setSaving(false); }
  };

  const grad = ROLE_GRAD[user?.role] || ROLE_GRAD.patient;

  const INFO_ROWS = [
    ['mail-outline', 'Email', user?.email],
    ['call-outline', 'Phone', user?.phone||'Not set'],
    ['water-outline', 'Blood Type', user?.bloodType&&user.bloodType!=='unknown'?user.bloodType:'Not set'],
    ['calendar-outline', 'Age', user?.age?`${user.age} years`:'Not set'],
    ['fitness-outline', 'Weight', user?.weight?`${user.weight} kg`:'Not set'],
    ['location-outline', 'Address', user?.address||'Not set'],
    ['shield-checkmark-outline', 'Verification', user?.isVerified?'Verified ✓':'Pending'],
  ];

  return (
    <ScrollView style={{flex:1, backgroundColor:C.bg}} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={grad} style={styles.header}>
        <TouchableOpacity onPress={()=>navigation.goBack()} style={styles.backBtn}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
        <View style={styles.avatarBox}>
          <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <View style={styles.roleBadge}><Text style={styles.roleText}>{user?.role?.toUpperCase()}</Text></View>
        <Text style={styles.userEmail}>{user?.email}</Text>
      </LinearGradient>

      <View style={styles.content}>
        {editing ? (
          <Card>
            <Text style={styles.cardTitle}>Edit Profile</Text>
            <FormInput label="Full Name" icon="person-outline" value={form.name} onChangeText={v=>setForm(p=>({...p,name:v}))} />
            <FormInput label="Phone" icon="call-outline" value={form.phone} onChangeText={v=>setForm(p=>({...p,phone:v}))} keyboardType="phone-pad" />
            <FormInput label="Age" icon="calendar-outline" value={form.age} onChangeText={v=>setForm(p=>({...p,age:v}))} keyboardType="numeric" />
            <FormInput label="Address" icon="location-outline" value={form.address} onChangeText={v=>setForm(p=>({...p,address:v}))} />
            <PrimaryButton title="Save Changes" onPress={saveProfile} loading={saving} style={{marginTop:6}} />
            <PrimaryButton title="Cancel" onPress={()=>setEditing(false)} variant="outline" style={{marginTop:8}} />
          </Card>
        ) : (
          <Card>
            <View style={styles.infoHeader}>
              <Text style={styles.cardTitle}>Profile Information</Text>
              <TouchableOpacity onPress={()=>setEditing(true)} style={styles.editBtn}><Ionicons name="create-outline" size={18} color={C.primaryMid} /><Text style={styles.editText}>Edit</Text></TouchableOpacity>
            </View>
            {INFO_ROWS.map(([icon,label,val])=>(
              <View key={label} style={styles.infoRow}>
                <Ionicons name={icon} size={16} color={C.textSoft} />
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoVal} numberOfLines={2}>{val}</Text>
              </View>
            ))}
          </Card>
        )}

        {/* Donor stats */}
        {user?.role==='donor' && (
          <Card>
            <Text style={styles.cardTitle}>Donation Stats</Text>
            {[['Total Donations', user?.totalDonations||0],['Accepted', user?.acceptedRequests||0],['Declined', user?.declinedRequests||0]].map(([l,v])=>(
              <View key={l} style={styles.infoRow}>
                <Ionicons name="heart" size={16} color={C.red} />
                <Text style={styles.infoLabel}>{l}</Text>
                <Text style={styles.infoVal}>{v}</Text>
              </View>
            ))}
          </Card>
        )}


        <PrimaryButton title="Sign Out" onPress={()=>Alert.alert('Sign Out','Are you sure?',[{text:'Cancel'},{text:'Sign Out',style:'destructive',onPress:logout}])} variant="danger" style={{marginBottom:30}} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { paddingTop:52, paddingBottom:28, paddingHorizontal:24, alignItems:'center', borderBottomLeftRadius:28, borderBottomRightRadius:28 },
  backBtn: { alignSelf:'flex-start', width:38, height:38, borderRadius:19, backgroundColor:'rgba(255,255,255,0.2)', justifyContent:'center', alignItems:'center', marginBottom:14 },
  avatarBox: { width:80, height:80, borderRadius:40, backgroundColor:'rgba(255,255,255,0.25)', justifyContent:'center', alignItems:'center', marginBottom:12, borderWidth:2, borderColor:'rgba(255,255,255,0.4)' },
  avatarText: { fontSize:30, fontWeight:'900', color:'#fff' },
  userName: { fontSize:22, fontWeight:'900', color:'#fff' },
  roleBadge: { backgroundColor:'rgba(255,255,255,0.2)', paddingHorizontal:14, paddingVertical:5, borderRadius:20, marginTop:8 },
  roleText: { color:'#fff', fontSize:12, fontWeight:'800', letterSpacing:1 },
  userEmail: { fontSize:12, color:'rgba(255,255,255,0.8)', marginTop:6 },
  content: { padding:14, paddingTop:16 },
  cardTitle: { fontSize:15, fontWeight:'800', color:C.text, marginBottom:14 },
  infoHeader: { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:14 },
  editBtn: { flexDirection:'row', alignItems:'center', gap:4, backgroundColor:C.primaryBg, paddingHorizontal:12, paddingVertical:6, borderRadius:8 },
  editText: { color:C.primaryMid, fontSize:13, fontWeight:'700' },
  infoRow: { flexDirection:'row', alignItems:'flex-start', paddingVertical:10, borderBottomWidth:1, borderColor:C.border, gap:10 },
  infoLabel: { fontSize:13, color:C.textSoft, width:90 },
  infoVal: { fontSize:13, color:C.text, fontWeight:'600', flex:1, textAlign:'right' },
});
export default ProfileScreen;
