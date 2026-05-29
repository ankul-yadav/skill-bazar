const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const mongoose   = require('mongoose');
const cors       = require('cors');
const dotenv     = require('dotenv');
const path       = require('path');
const jwt        = require('jsonwebtoken');

dotenv.config();

const app    = express();
const server = http.createServer(app);

// ── Socket.io ─────────────────────────────────────────────────────────────
const io = new Server(server, { cors: { origin: '*', methods: ['GET','POST'] } });
app.set('io', io);

// ── Middleware ─────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── REST Routes ────────────────────────────────────────────────────────────
app.use('/api/auth',          require('./routes/auth.routes'));
app.use('/api/gigs',          require('./routes/gig.routes'));
app.use('/api/orders',        require('./routes/order.routes'));
app.use('/api/users',         require('./routes/user.routes'));
app.use('/api/messages',      require('./routes/message.routes'));
app.use('/api/reviews',       require('./routes/review.routes'));
app.use('/api/payments',      require('./routes/payment.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/admin',         require('./routes/admin.routes'));

app.get('/', (req, res) => res.json({ success: true, message: 'SkillBazar API running! ⚡' }));

app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE')
    return res.status(400).json({ success: false, message: 'File too large. Max 50 MB.' });
  console.error(err.stack);
  res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
});

// ── Socket.io ─────────────────────────────────────────────────────────────
const onlineUsers = new Map();
module.exports.onlineUsers = onlineUsers;

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('No token'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.id;
    next();
  } catch { next(new Error('Invalid token')); }
});

io.on('connection', (socket) => {
  const uid = socket.userId;
  onlineUsers.set(uid, socket.id);
  io.emit('online_users', Array.from(onlineUsers.keys()));
  socket.emit('join_room');
  socket.join(`user_${uid}`);

  socket.on('send_message', async (data) => {
    try {
      const Message      = require('./models/Message.model');
      const Notification = require('./models/Notification.model');
      const User         = require('./models/User.model');
      const sender = await User.findById(uid).select('name');
      const msg = await Message.create({ sender: uid, receiver: data.receiverId, text: data.text, order: data.orderId || undefined });
      await msg.populate('sender receiver', 'name username avatar');
      const rSid = onlineUsers.get(data.receiverId);
      if (rSid) io.to(rSid).emit('receive_message', { message: msg, conversationWith: uid });
      socket.emit('message_sent', { message: msg });
      const notif = await Notification.create({ user: data.receiverId, icon: '💬', title: 'New Message', message: `${sender.name}: "${data.text.slice(0,50)}"` });
      if (rSid) io.to(rSid).emit('new_notification', notif);
      io.to(`user_${data.receiverId}`).emit('new_notification', notif);
    } catch (err) { socket.emit('error', { message: err.message }); }
  });

  socket.on('typing_start', (d) => { const s = onlineUsers.get(d.receiverId); if (s) io.to(s).emit('user_typing', { userId: uid }); });
  socket.on('typing_stop',  (d) => { const s = onlineUsers.get(d.receiverId); if (s) io.to(s).emit('user_stop_typing', { userId: uid }); });
  socket.on('mark_read', async (d) => {
    try {
      const Message = require('./models/Message.model');
      await Message.updateMany({ sender: d.senderId, receiver: uid, isRead: false }, { isRead: true });
      const senderSid = onlineUsers.get(d.senderId);
      if (senderSid) io.to(senderSid).emit('messages_read', { by: uid });
    } catch {}
  });
  socket.on('disconnect', () => { onlineUsers.delete(uid); io.emit('online_users', Array.from(onlineUsers.keys())); });
});

// ── DB + Start ─────────────────────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected!');
    server.listen(process.env.PORT || 5000, () =>
      console.log(`🚀 SkillBazar server running on port ${process.env.PORT || 5000}`)
    );
  })
  .catch(err => { console.error('❌ MongoDB error:', err.message); process.exit(1); });
