const Message = require('../models/Message.model');

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/messages/conversations
// @desc    Get all unique conversations for the logged-in user
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    const messages = await Message.find({
      $or: [{ sender: userId }, { receiver: userId }],
    })
      .sort({ createdAt: -1 })
      .populate('sender receiver', 'name username avatar isVerified');

    // Group messages by conversation partner
    const convMap = {};

    messages.forEach((msg) => {
      const partner =
        msg.sender._id.toString() === userId.toString() ? msg.receiver : msg.sender;
      const key = partner._id.toString();

      if (!convMap[key]) {
        convMap[key] = {
          partner,
          lastMessage: msg.text,
          time:        msg.createdAt,
          unreadCount: 0,
        };
      }

      // Count unread messages from the partner
      if (!msg.isRead && msg.receiver._id.toString() === userId.toString()) {
        convMap[key].unreadCount += 1;
      }
    });

    res.json({ success: true, conversations: Object.values(convMap) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/messages/:userId
// @desc    Get full message history with a specific user
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.getMessages = async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [
        { sender: req.user._id, receiver: req.params.userId },
        { sender: req.params.userId, receiver: req.user._id },
      ],
    })
      .sort({ createdAt: 1 })
      .populate('sender receiver', 'name username avatar');

    // Mark incoming messages as read
    await Message.updateMany(
      { sender: req.params.userId, receiver: req.user._id, isRead: false },
      { isRead: true }
    );

    res.json({ success: true, messages });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/messages
// @desc    Send a message to another user
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.sendMessage = async (req, res) => {
  try {
    const { receiverId, text, orderId } = req.body;

    const msg = await Message.create({
      sender:   req.user._id,
      receiver: receiverId,
      text,
      order: orderId || undefined,
    });

    await msg.populate('sender receiver', 'name username avatar');

    res.status(201).json({ success: true, message: msg });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
