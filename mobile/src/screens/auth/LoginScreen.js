import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import { C } from '../../utils/colors';

const { height } = Dimensions.get('window');

const LoginScreen = ({ navigation }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Enter a valid email';
    if (!password) e.password = 'Password is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err) {
      Alert.alert('Login Failed', err.message);
    } finally { setLoading(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <LinearGradient colors={['#0B3D91', '#1557C0', '#2563EB']} style={styles.gradient}>
        <View style={styles.heroSection}>
          <View style={styles.logoCircle}>
            <Ionicons name="heart-circle" size={52} color="#fff" />
          </View>
          <Text style={styles.appTitle}>HealthCare AI</Text>
        </View>
      </LinearGradient>

      <ScrollView style={styles.formSheet} contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled" bounces={false}>
        <Text style={styles.heading}>Welcome Back</Text>
        <Text style={styles.subheading}>Sign in to your account</Text>

        <FormInput
          label="Email Address"
          icon="mail-outline"
          placeholder="your@email.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.email}
        />
        <FormInput
          label="Password"
          icon="lock-closed-outline"
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          error={errors.password}
        />

        <PrimaryButton title="Sign In" onPress={handleLogin} loading={loading} style={styles.btn} />

        <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.switchRow}>
          <Text style={styles.switchText}>Don't have an account? </Text>
          <Text style={styles.switchLink}>Create Account</Text>
        </TouchableOpacity>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={16} color={C.primaryMid} />
          <Text style={styles.infoText}>Register as Patient, Donor, or Staff using the Create Account option above.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  gradient: { height: height * 0.40, justifyContent: 'flex-end', paddingBottom: 28, paddingHorizontal: 24 },
  heroSection: { alignItems: 'center' },
  logoCircle: { width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginBottom: 12, borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  appTitle: { fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: 0.5 },
  appSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 12 },
  pill: { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  pillText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  formSheet: { flex: 1, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -20 },
  formContent: { padding: 24, paddingTop: 28 },
  heading: { fontSize: 24, fontWeight: '800', color: C.text, marginBottom: 4 },
  subheading: { fontSize: 14, color: C.textSoft, marginBottom: 22 },
  btn: { marginTop: 4, marginBottom: 18 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 20 },
  switchText: { fontSize: 14, color: C.textSoft },
  switchLink: { fontSize: 14, color: C.primaryMid, fontWeight: '700' },
  infoBox: { flexDirection: 'row', backgroundColor: C.primaryBg, borderRadius: 10, padding: 12, gap: 8 },
  infoText: { flex: 1, fontSize: 12, color: C.primaryMid, lineHeight: 18 },
});

export default LoginScreen;
