const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const httpServer = http.createServer(app);

// Socket.io with CORS
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE'] },
  pingTimeout: 60000,
});

// Security Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Rate Limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200, message: 'Too many requests' });
app.use('/api/', limiter);

// Share io with routes
app.set('io', io);

// MongoDB Connection with retry
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI ||"mongodb://localhost:27017/HealthCare");
    console.log(`✅ MongoDB Connected: ${mongoose.connection.host}`);
  } catch (err) {
    console.error('❌ MongoDB Error:', err.message);
    setTimeout(connectDB, 5000);
  }
};
connectDB();

// Routes
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/appointments',  require('./routes/appointments'));
app.use('/api/donors',        require('./routes/donors'));
app.use('/api/emergency',     require('./routes/emergency'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/ai',            require('./routes/ai'));
app.use('/api/admin',         require('./routes/admin'));
app.use('/api/health',        require('./routes/healthCheck'));

// Health check endpoint
app.get('/', (req, res) => res.json({
  status: 'running',
  app: 'AI Healthcare Emergency Intelligence System',
  version: '1.0.0',
  timestamp: new Date().toISOString()
}));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ message: err.message || 'Internal Server Error' });
});

// ==================== SOCKET.IO REAL-TIME ENGINE ====================
const onlineUsers = new Map();     // userId -> { socketId, role, name }
const donorSockets = new Map();    // donorId -> socketId
app.set('onlineUsers', onlineUsers);
app.set('donorSockets', donorSockets);

io.on('connection', (socket) => {
  // Register authenticated user
  socket.on('user:register', ({ userId, role, name }) => {
    onlineUsers.set(userId, { socketId: socket.id, role, name });
    if (role === 'donor') donorSockets.set(userId, socket.id);
    socket.join(`role:${role}`);
    socket.join(`user:${userId}`);
    io.to('role:staff').emit('user:online', { userId, name, role });
    console.log(`🟢 ${role} connected: ${name} (${userId})`);
  });

  // Donor location update (real-time GPS tracking)
  socket.on('donor:location_update', ({ donorId, latitude, longitude }) => {
    onlineUsers.get(donorId) && io.to('role:staff').emit('donor:location_changed', { donorId, latitude, longitude });
  });

  // Patient tracking emergency request status
  socket.on('emergency:watching', (requestId) => {
    socket.join(`emergency:${requestId}`);
  });

  // Donor navigating to hospital (live tracking)
  socket.on('donor:en_route', ({ requestId, donorId, eta }) => {
    io.to(`emergency:${requestId}`).emit('donor:eta_update', { donorId, eta });
  });

  // Staff/Admin broadcast to all patients
  socket.on('broadcast:announcement', ({ message, targetRole }) => {
    io.to(`role:${targetRole || 'patient'}`).emit('system:announcement', { message, timestamp: new Date() });
  });

  // Typing indicator for chat
  socket.on('chat:typing', ({ requestId, name }) => {
    socket.to(`emergency:${requestId}`).emit('chat:user_typing', { name });
  });

  socket.on('disconnect', () => {
    for (const [uid, data] of onlineUsers.entries()) {
      if (data.socketId === socket.id) {
        onlineUsers.delete(uid);
        donorSockets.delete(uid);
        io.to('role:staff').emit('user:offline', { userId: uid });
        console.log(`🔴 Disconnected: ${data.name}`);
        break;
      }
    }
  });
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Socket.io ready for real-time connections`);
});

module.exports = { app, io };
