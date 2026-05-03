import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../utils/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { bootstrap(); }, []);

  const bootstrap = async () => {
    try {
      const [tk, u] = await Promise.all([
        AsyncStorage.getItem('authToken'),
        AsyncStorage.getItem('authUser'),
      ]);
      if (tk && u) {
        const parsed = JSON.parse(u);
        setToken(tk); setUser(parsed);
        connectSocket(parsed._id, parsed.role, parsed.name);
      }
    } catch {} finally { setLoading(false); }
  };

  const persist = async (tk, u) => {
    await AsyncStorage.multiSet([['authToken', tk], ['authUser', JSON.stringify(u)]]);
    setToken(tk); setUser(u);
    connectSocket(u._id, u.role, u.name);
  };

  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    await persist(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await api.post('/auth/register', payload);
    await persist(data.token, data.user);
    return data.user;
  };

  const logout = async () => {
    disconnectSocket();
    await AsyncStorage.multiRemove(['authToken', 'authUser']);
    setToken(null); setUser(null);
  };

  const refreshUser = async () => {
    try {
      const data = await api.get('/auth/profile');
      setUser(data.user);
      await AsyncStorage.setItem('authUser', JSON.stringify(data.user));
    } catch {}
  };

  const updateUser = useCallback((updates) => {
    setUser(prev => { const u = { ...prev, ...updates }; AsyncStorage.setItem('authUser', JSON.stringify(u)); return u; });
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
