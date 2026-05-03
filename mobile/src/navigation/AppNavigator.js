import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { C } from '../utils/colors';

// Auth
import LoginScreen    from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';

// Patient
import PatientHomeScreen    from '../screens/patient/PatientHomeScreen';
import BookAppointmentScreen from '../screens/patient/BookAppointmentScreen';
import MyAppointmentsScreen  from '../screens/patient/MyAppointmentsScreen';
import VoiceBookingScreen    from '../screens/patient/VoiceBookingScreen';
import EmergencyRequestScreen from '../screens/patient/EmergencyRequestScreen';

// Donor
import DonorHomeScreen from '../screens/donor/DonorHomeScreen';

// Staff
import StaffDashboardScreen from '../screens/staff/StaffDashboardScreen';

// Admin
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';

// Shared
import NotificationsScreen from '../screens/NotificationsScreen';
import ProfileScreen       from '../screens/ProfileScreen';

const Stack = createStackNavigator();
const Tab   = createBottomTabNavigator();

const SCREEN_OPTIONS = { headerShown: false };

// ── Auth ──────────────────────────────────────────────────
const AuthNavigator = () => (
  <Stack.Navigator screenOptions={SCREEN_OPTIONS}>
    <Stack.Screen name="Login"    component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
  </Stack.Navigator>
);

// ── Patient ───────────────────────────────────────────────
const PatientStack = () => (
  <Stack.Navigator screenOptions={SCREEN_OPTIONS}>
    <Stack.Screen name="PatientHome"       component={PatientHomeScreen} />
    <Stack.Screen name="BookAppointment"   component={BookAppointmentScreen} />
    <Stack.Screen name="MyAppointments"    component={MyAppointmentsScreen} />
    <Stack.Screen name="VoiceBooking"      component={VoiceBookingScreen} />
    <Stack.Screen name="EmergencyRequest"  component={EmergencyRequestScreen} />
    <Stack.Screen name="Notifications"     component={NotificationsScreen} />
    <Stack.Screen name="Profile"           component={ProfileScreen} />
  </Stack.Navigator>
);

const PatientTabs = () => (
  <Tab.Navigator screenOptions={({ route }) => ({
    headerShown: false,
    tabBarActiveTintColor: C.primary,
    tabBarInactiveTintColor: C.textSoft,
    tabBarStyle: { height:62, paddingBottom:8, paddingTop:4, borderTopWidth:1, borderTopColor:C.border, backgroundColor:'#fff' },
    tabBarLabelStyle: { fontSize:11, fontWeight:'700' },
    tabBarIcon: ({ color, size }) => {
      const icons = { Home:'home', Appointments:'calendar', Emergency:'alert-circle', Profile:'person-circle' };
      return <Ionicons name={icons[route.name]||'home'} size={size} color={color} />;
    },
  })}>
    <Tab.Screen name="Home"         component={PatientStack} />
    <Tab.Screen name="Appointments" component={MyAppointmentsScreen} />
    <Tab.Screen name="Emergency"    component={EmergencyRequestScreen} />
    <Tab.Screen name="Profile"      component={ProfileScreen} />
  </Tab.Navigator>
);

// ── Donor ─────────────────────────────────────────────────
const DonorStack = () => (
  <Stack.Navigator screenOptions={SCREEN_OPTIONS}>
    <Stack.Screen name="DonorHome"     component={DonorHomeScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="Profile"       component={ProfileScreen} />
  </Stack.Navigator>
);

const DonorTabs = () => (
  <Tab.Navigator screenOptions={({ route }) => ({
    headerShown: false,
    tabBarActiveTintColor: C.red,
    tabBarInactiveTintColor: C.textSoft,
    tabBarStyle: { height:62, paddingBottom:8, paddingTop:4, borderTopWidth:1, borderTopColor:C.border, backgroundColor:'#fff' },
    tabBarLabelStyle: { fontSize:11, fontWeight:'700' },
    tabBarIcon: ({ color, size }) => {
      const icons = { Dashboard:'heart', Notifications:'notifications', Profile:'person-circle' };
      return <Ionicons name={icons[route.name]||'home'} size={size} color={color} />;
    },
  })}>
    <Tab.Screen name="Dashboard"    component={DonorStack} />
    <Tab.Screen name="Notifications" component={NotificationsScreen} />
    <Tab.Screen name="Profile"      component={ProfileScreen} />
  </Tab.Navigator>
);

// ── Staff ─────────────────────────────────────────────────
const StaffStack = () => (
  <Stack.Navigator screenOptions={SCREEN_OPTIONS}>
    <Stack.Screen name="StaffDashboard" component={StaffDashboardScreen} />
    <Stack.Screen name="Notifications"  component={NotificationsScreen} />
    <Stack.Screen name="Profile"        component={ProfileScreen} />
  </Stack.Navigator>
);

// ── Admin ─────────────────────────────────────────────────
const AdminStack = () => (
  <Stack.Navigator screenOptions={SCREEN_OPTIONS}>
    <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
    <Stack.Screen name="Notifications"  component={NotificationsScreen} />
    <Stack.Screen name="Profile"        component={ProfileScreen} />
  </Stack.Navigator>
);

// ── Splash ────────────────────────────────────────────────
const SplashScreen = () => (
  <View style={styles.splash}>
    <Ionicons name="heart-circle" size={72} color={C.primaryMid} />
    <Text style={styles.splashTitle}>HealthCare AI</Text>
    <Text style={styles.splashSub}>Emergency Intelligence System</Text>
    <ActivityIndicator color={C.primaryMid} size="small" style={{marginTop:24}} />
  </View>
);

// ── Root ──────────────────────────────────────────────────
const AppNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) return <SplashScreen />;

  const renderNavigator = () => {
    if (!user) return <AuthNavigator />;
    switch (user.role) {
      case 'donor': return <DonorTabs />;
      case 'staff': return <StaffStack />;
      case 'admin': return <AdminStack />;
      default:      return <PatientTabs />;
    }
  };

  return <NavigationContainer>{renderNavigator()}</NavigationContainer>;
};

const styles = StyleSheet.create({
  splash: { flex:1, justifyContent:'center', alignItems:'center', backgroundColor:'#fff' },
  splashTitle: { fontSize:30, fontWeight:'900', color:C.primary, marginTop:14 },
  splashSub: { fontSize:14, color:C.textSoft, marginTop:6 },
});

export default AppNavigator;
