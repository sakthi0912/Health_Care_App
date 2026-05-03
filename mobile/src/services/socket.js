import { io } from 'socket.io-client';
import { BASE_URL } from '../utils/api';

let socket = null;

export const connectSocket = (userId, role, name) => {
  if (socket?.connected) return socket;
  socket = io(BASE_URL, {
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 2000,
  });
  socket.on('connect', () => {
    console.log('🟢 Socket connected');
    socket.emit('user:register', { userId, role, name });
  });
  socket.on('disconnect', (reason) => console.log('🔴 Socket disconnected:', reason));
  socket.on('connect_error', (err) => console.log('⚠️ Socket error:', err.message));
  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) { socket.disconnect(); socket = null; }
};
