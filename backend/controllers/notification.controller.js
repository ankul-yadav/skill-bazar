const Notification = require('../models/Notification.model');

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/notifications
// @desc    Get all notifications for the logged-in user
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.getNotifications = async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(30);

  res.json({
    success:       true,
    notifications,
    unreadCount:   notifications.filter((n) => !n.isRead).length,
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PATCH /api/notifications/read-all
// @desc    Mark all notifications as read
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.markAllRead = async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true, message: 'All notifications marked as read.' });
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PATCH /api/notifications/:id/read
// @desc    Mark a single notification as read
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.markRead = async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true }
  );
  res.json({ success: true });
};
