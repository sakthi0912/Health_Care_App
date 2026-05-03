import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ⚠️  CHANGE THIS to your computer's local IP address
// Windows: run `ipconfig` → IPv4 Address
// Mac/Linux: run `ifconfig` → inet address
export const BASE_URL = 'http://10.255.122.33:5000';

const api = axios.create({ baseURL: `${BASE_URL}/api`, timeout: 15000 });

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('authToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => Promise.reject(new Error(err.response?.data?.message || err.message || 'Network error'))
);

export default api;
