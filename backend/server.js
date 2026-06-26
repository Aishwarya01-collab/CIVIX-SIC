const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const complaintRoutes = require('./routes/complaintRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const Message = require('./models/Message');
const Complaint = require('./models/Complaint');
const path = require('path');
const { startSlaMonitor } = require('./utils/slaMonitor');

// Connect Database
connectDB();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  }
});

// Make io available globally in req/app
app.set('io', io);

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/notifications', notificationRoutes);

// Make uploads folder static
app.use('/uploads', express.static(path.join(__dirname, '/uploads')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Civix Backend is running' });
});

// Socket.io connection for chat
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('join_complaint', (complaintId) => {
    socket.join(complaintId);
    console.log(`User joined room: ${complaintId}`);
  });

  socket.on('send_message', async (data) => {
    const { complaintId, senderId, text } = data;
    try {
      const UserLib = require('./models/User');
      const senderObj = await UserLib.findById(senderId);
      const role = senderObj ? senderObj.role : 'Citizen';

      // Save message to Database
      const message = await Message.create({
        complaint: complaintId,
        sender: senderId,
        text,
        sender_type: role
      });
      // Broadcast message to room
      const populatedMessage = await message.populate('sender', 'name role');
      
      // Update complaint unread status
      if (role === 'Citizen') {
        await Complaint.findByIdAndUpdate(complaintId, { $inc: { unreadByOfficerCount: 1 } });
      } else {
        await Complaint.findByIdAndUpdate(complaintId, { $inc: { unreadByCitizenCount: 1 } });
      }

      io.to(complaintId).emit('receive_message', populatedMessage);
    } catch (error) {
      console.error('Error saving message:', error);
    }
  });

  socket.on('mark_read', ({ complaintId, readerRole }) => {
    // Notify room that read status has been updated
    io.to(complaintId).emit('messages_read', { readerRole });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Start SLA Monitor
startSlaMonitor(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
