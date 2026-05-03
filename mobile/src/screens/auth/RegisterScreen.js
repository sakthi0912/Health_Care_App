import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import GradientHeader from '../../components/GradientHeader';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import { C } from '../../utils/colors';

// AFTER (admin added)
const ROLES = [
  { id:'patient', label:'Patient', icon:'person',    desc:'Book appointments & request donors' },
  { id:'donor',   label:'Donor',   icon:'heart',     desc:'Donate blood or breast milk' },
  { id:'staff',   label:'Staff',   icon:'medical',   desc:'Manage patients & emergencies' },
  { id:'admin',   label:'Admin',   icon:'shield',    desc:'System management & administration' },
];
const BLOOD_TYPES = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const GENDERS = ['male','female','other','prefer_not_to_say'];

const RegisterScreen = ({ navigation }) => {
  const { register } = useAuth();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState('');
  const [form, setForm] = useState({ name:'', email:'', password:'', phone:'', age:'', gender:'', bloodType:'', weight:'', address:'', department:'', specialization:'' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const validateStep1 = () => {
    if (!role) { Alert.alert('Select Role', 'Please choose your role'); return false; }
    return true;
  };

  const validateStep2 = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Full name required';
    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Valid email required';
    if (!form.password || form.password.length < 6) e.password = 'Password min 6 characters';
    if (!form.phone.trim()) e.phone = 'Phone number required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateStep2()) return;
    setLoading(true);
    try {
      const payload = { ...form, role, age: parseInt(form.age) || undefined, weight: parseFloat(form.weight) || undefined };
      await register(payload);
    } catch (err) {
      Alert.alert('Registration Failed', err.message);
    } finally { setLoading(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex:1 }} behavior={Platform.OS==='ios'?'padding':undefined}>
      <GradientHeader title="Create Account" onBack={() => step === 1 ? navigation.goBack() : setStep(1)} subtitle={`Step ${step} of 2`} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        {step === 1 && (
          <>
            <Text style={styles.stepTitle}>Choose your role</Text>
            <Text style={styles.stepSub}>This determines your access and features</Text>
            {ROLES.map(r => (
              <TouchableOpacity key={r.id} style={[styles.roleCard, role===r.id && styles.roleCardActive]} onPress={() => setRole(r.id)}>
                <View style={[styles.roleIcon, { backgroundColor: role===r.id ? C.primaryBg : C.bg }]}>
                  <Ionicons name={r.icon} size={26} color={role===r.id ? C.primaryMid : C.textSoft} />
                </View>
                <View style={styles.roleInfo}>
                  <Text style={[styles.roleLabel, role===r.id && {color: C.primaryMid}]}>{r.label}</Text>
                  <Text style={styles.roleDesc}>{r.desc}</Text>
                </View>
                {role === r.id && <Ionicons name="checkmark-circle" size={22} color={C.primaryMid} />}
              </TouchableOpacity>
            ))}
            <PrimaryButton title="Continue" onPress={() => { if(validateStep1()) setStep(2); }} style={{marginTop:16}} />
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.stepTitle}>Personal Details</Text>
            <FormInput label="Full Name *" icon="person-outline" placeholder="Dr. / Mr. / Ms. Your Name" value={form.name} onChangeText={v=>set('name',v)} error={errors.name} />
            <FormInput label="Email Address *" icon="mail-outline" placeholder="you@example.com" value={form.email} onChangeText={v=>set('email',v)} keyboardType="email-address" autoCapitalize="none" error={errors.email} />
            <FormInput label="Password *" icon="lock-closed-outline" placeholder="Minimum 6 characters" value={form.password} onChangeText={v=>set('password',v)} secureTextEntry error={errors.password} />
            <FormInput label="Phone Number *" icon="call-outline" placeholder="+91 98765 43210" value={form.phone} onChangeText={v=>set('phone',v)} keyboardType="phone-pad" error={errors.phone} />
            <FormInput label="Age" icon="calendar-outline" placeholder="25" value={form.age} onChangeText={v=>set('age',v)} keyboardType="numeric" />

            <Text style={styles.sectionLabel}>Gender</Text>
            <View style={styles.chipRow}>
              {GENDERS.map(g => (
                <TouchableOpacity key={g} style={[styles.chip, form.gender===g && styles.chipActive]} onPress={()=>set('gender',g)}>
                  <Text style={[styles.chipText, form.gender===g && styles.chipTextActive]}>{g.replace('_',' ')}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {(role==='donor' || role==='patient') && (
              <>
                <Text style={styles.sectionLabel}>Blood Type</Text>
                <View style={styles.chipRow}>
                  {BLOOD_TYPES.map(bt => (
                    <TouchableOpacity key={bt} style={[styles.chip, form.bloodType===bt && styles.chipBlood]} onPress={()=>set('bloodType', form.bloodType===bt?'':bt)}>
                      <Text style={[styles.chipText, form.bloodType===bt && styles.chipTextActive]}>{bt}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {role==='donor' && (
              <FormInput label="Weight (kg)" icon="fitness-outline" placeholder="60" value={form.weight} onChangeText={v=>set('weight',v)} keyboardType="numeric" />
            )}
            {role==='staff' && (
              <>
                <FormInput label="Department" icon="business-outline" placeholder="e.g. Cardiology" value={form.department} onChangeText={v=>set('department',v)} />
                <FormInput label="License / Staff ID" icon="card-outline" placeholder="MCI-XXXXXX" value={form.specialization} onChangeText={v=>set('specialization',v)} />
              </>
            )}
            <FormInput label="Address" icon="location-outline" placeholder="Your city / hospital area" value={form.address} onChangeText={v=>set('address',v)} />

            <PrimaryButton title={`Register as ${role.charAt(0).toUpperCase()+role.slice(1)}`} onPress={handleSubmit} loading={loading} style={{marginTop:8, marginBottom:6}} />
            <TouchableOpacity onPress={()=>navigation.navigate('Login')} style={styles.loginLink}>
              <Text style={styles.loginLinkText}>Already have an account? <Text style={{color:C.primaryMid, fontWeight:'700'}}>Sign In</Text></Text>
            </TouchableOpacity>
          </>
        )}
        <View style={{height:30}} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  scroll: { flex:1, backgroundColor:'#fff' },
  content: { padding:20 },
  stepTitle: { fontSize:20, fontWeight:'800', color:C.text, marginBottom:4 },
  stepSub: { fontSize:14, color:C.textSoft, marginBottom:20 },
  roleCard: { flexDirection:'row', alignItems:'center', padding:16, borderRadius:16, borderWidth:1.5, borderColor:C.border, marginBottom:10, backgroundColor:'#fff' },
  roleCardActive: { borderColor:C.primaryMid, backgroundColor:C.primaryBg },
  roleIcon: { width:50, height:50, borderRadius:25, justifyContent:'center', alignItems:'center', marginRight:14 },
  roleInfo: { flex:1 },
  roleLabel: { fontSize:16, fontWeight:'700', color:C.text },
  roleDesc: { fontSize:12, color:C.textSoft, marginTop:2 },
  sectionLabel: { fontSize:13, fontWeight:'700', color:C.textMid, marginBottom:10, marginTop:4 },
  chipRow: { flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:14 },
  chip: { paddingHorizontal:14, paddingVertical:8, borderRadius:20, borderWidth:1.5, borderColor:C.border, backgroundColor:C.bg },
  chipActive: { backgroundColor:C.primaryMid, borderColor:C.primaryMid },
  chipBlood: { backgroundColor:C.red, borderColor:C.red },
  chipText: { fontSize:13, fontWeight:'600', color:C.textMid },
  chipTextActive: { color:'#fff' },
  loginLink: { alignItems:'center', marginTop:8 },
  loginLinkText: { fontSize:14, color:C.textSoft },
});
export default RegisterScreen;
