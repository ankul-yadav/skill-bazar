const User        = require('../models/User.model');
const Gig         = require('../models/Gig.model');
const Order       = require('../models/Order.model');
const Review      = require('../models/Review.model');
const Transaction = require('../models/Transaction.model');

// ─────────────────────────────────────────────────────────────────
// DASHBOARD STATS
// ─────────────────────────────────────────────────────────────────

// @GET /api/admin/stats
exports.getDashboardStats = async (req, res) => {
  try {
    const now       = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const last30    = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const last7     = new Date(now - 7  * 24 * 60 * 60 * 1000);

    // Run all counts in parallel
    const [
      totalUsers, newUsersMonth, activeUsers,
      totalGigs,  activeGigs,
      totalOrders, ordersMonth, completedOrders, disputedOrders,
      totalRevenue, monthRevenue,
      pendingWithdrawals,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: startOfMonth } }),
      User.countDocuments({ lastLoginDate: { $gte: last7 } }),

      Gig.countDocuments(),
      Gig.countDocuments({ isActive: true }),

      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: startOfMonth } }),
      Order.countDocuments({ status: 'Completed' }),
      Order.countDocuments({ status: 'Disputed' }),

      Transaction.aggregate([
        { $match: { type: 'credit', status: 'Completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { type: 'credit', status: 'Completed', createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),

      Transaction.countDocuments({ method: { $in: ['jazzcash','easypaisa'] }, status: 'Pending' }),
    ]);

    // Daily signups for last 30 days (chart data)
    const dailySignups = await User.aggregate([
      { $match: { createdAt: { $gte: last30 } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    // Daily revenue for last 30 days
    const dailyRevenue = await Transaction.aggregate([
      { $match: { type: 'credit', status: 'Completed', createdAt: { $gte: last30 } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, amount: { $sum: '$amount' } } },
      { $sort: { _id: 1 } },
    ]);

    // Orders by status
    const ordersByStatus = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Top categories by gig count
    const topCategories = await Gig.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 }, avgPrice: { $avg: '$price' } } },
      { $sort: { count: -1 } },
    ]);

    res.json({
      success: true,
      stats: {
        users:    { total: totalUsers, newThisMonth: newUsersMonth, activeThisWeek: activeUsers },
        gigs:     { total: totalGigs,  active: activeGigs },
        orders:   { total: totalOrders, thisMonth: ordersMonth, completed: completedOrders, disputed: disputedOrders },
        revenue:  { total: totalRevenue[0]?.total || 0, thisMonth: monthRevenue[0]?.total || 0 },
        pendingWithdrawals,
      },
      charts: { dailySignups, dailyRevenue, ordersByStatus, topCategories },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────
// USER MANAGEMENT
// ─────────────────────────────────────────────────────────────────

// @GET /api/admin/users
exports.getUsers = async (req, res) => {
  try {
    const { search, role, page = 1, limit = 20, sort = 'newest' } = req.query;
    const filter = {};
    if (search) filter.$or = [
      { name:     { $regex: search, $options: 'i' } },
      { email:    { $regex: search, $options: 'i' } },
      { username: { $regex: search, $options: 'i' } },
    ];
    if (role) filter.role = role;

    const sortMap = { newest: { createdAt:-1 }, oldest: { createdAt:1 }, name: { name:1 } };
    const sortObj  = sortMap[sort] || { createdAt: -1 };

    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit));
    const skip     = (pageNum - 1) * limitNum;

    const [total, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter).sort(sortObj).skip(skip).limit(limitNum).select('-password'),
    ]);

    res.json({
      success: true, users,
      pagination: { total, totalPages: Math.ceil(total/limitNum), currentPage: pageNum, hasNext: pageNum < Math.ceil(total/limitNum), hasPrev: pageNum > 1 },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @GET /api/admin/users/:id
exports.getUserDetail = async (req, res) => {
  try {
    const user   = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    const gigs   = await Gig.find({ seller: req.params.id }).select('title price rating totalReviews views isActive');
    const orders = await Order.find({ $or: [{ buyer: req.params.id }, { seller: req.params.id }] })
      .populate('gig', 'title').sort({ createdAt: -1 }).limit(10);
    res.json({ success: true, user, gigs, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @PATCH /api/admin/users/:id/ban
exports.banUser = async (req, res) => {
  try {
    const { reason } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.isAdmin) return res.status(400).json({ success: false, message: 'Cannot ban an admin.' });
    user.isBanned  = true;
    user.banReason = reason || 'Violated Terms of Service';
    await user.save();
    res.json({ success: true, message: `${user.name} has been banned.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @PATCH /api/admin/users/:id/unban
exports.unbanUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    user.isBanned  = false;
    user.banReason = '';
    await user.save();
    res.json({ success: true, message: `${user.name} has been unbanned.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @PATCH /api/admin/users/:id/verify
exports.verifySeller = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    user.isVerified = !user.isVerified;
    await user.save();
    res.json({ success: true, message: `Seller ${user.isVerified ? 'verified' : 'unverified'}.`, isVerified: user.isVerified });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @PATCH /api/admin/users/:id/level
exports.setSellerLevel = async (req, res) => {
  try {
    const { level } = req.body;
    const valid = ['New','Rising','Pro','Top Rated'];
    if (!valid.includes(level)) return res.status(400).json({ success: false, message: 'Invalid level.' });
    const user = await User.findByIdAndUpdate(req.params.id, { level }, { new: true }).select('-password');
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────
// GIG MANAGEMENT
// ─────────────────────────────────────────────────────────────────

// @GET /api/admin/gigs
exports.getGigs = async (req, res) => {
  try {
    const { search, category, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (search)   filter.title    = { $regex: search, $options: 'i' };
    if (category) filter.category = category;

    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit));
    const skip     = (pageNum - 1) * limitNum;

    const [total, gigs] = await Promise.all([
      Gig.countDocuments(filter),
      Gig.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum)
        .populate('seller', 'name username isVerified'),
    ]);

    res.json({
      success: true, gigs,
      pagination: { total, totalPages: Math.ceil(total/limitNum), currentPage: pageNum },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @PATCH /api/admin/gigs/:id/toggle
exports.toggleGig = async (req, res) => {
  try {
    const gig = await Gig.findById(req.params.id);
    if (!gig) return res.status(404).json({ success: false, message: 'Gig not found.' });
    gig.isActive = !gig.isActive;
    await gig.save();
    res.json({ success: true, message: `Gig ${gig.isActive ? 'activated' : 'deactivated'}.`, isActive: gig.isActive });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @DELETE /api/admin/gigs/:id
exports.deleteGig = async (req, res) => {
  try {
    await Gig.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Gig deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────
// ORDER MANAGEMENT
// ─────────────────────────────────────────────────────────────────

// @GET /api/admin/orders
exports.getOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit));
    const skip     = (pageNum - 1) * limitNum;

    const [total, orders] = await Promise.all([
      Order.countDocuments(filter),
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum)
        .populate('buyer seller', 'name username email')
        .populate('gig', 'title price'),
    ]);

    res.json({
      success: true, orders,
      pagination: { total, totalPages: Math.ceil(total/limitNum), currentPage: pageNum },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @PATCH /api/admin/orders/:id/resolve
// Admin resolves a dispute
exports.resolveDispute = async (req, res) => {
  try {
    const { resolution, refundBuyer } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (order.status !== 'Disputed')
      return res.status(400).json({ success: false, message: 'Order is not in disputed state.' });

    if (refundBuyer) {
      // Refund buyer
      await User.findByIdAndUpdate(order.buyer,  { $inc: { walletBalance: order.finalPrice, escrowBalance: -order.finalPrice } });
      order.status = 'Cancelled';
    } else {
      // Release to seller
      await User.findByIdAndUpdate(order.seller, { $inc: { walletBalance: order.finalPrice } });
      await User.findByIdAndUpdate(order.buyer,  { $inc: { escrowBalance: -order.finalPrice } });
      order.status = 'Completed';
    }

    order.disputeReason = `Resolved by admin: ${resolution || 'No reason given'}`;
    await order.save();

    res.json({ success: true, message: `Dispute resolved. ${refundBuyer ? 'Buyer refunded.' : 'Payment released to seller.'}`, order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────
// WITHDRAWAL MANAGEMENT
// ─────────────────────────────────────────────────────────────────

// @GET /api/admin/withdrawals
exports.getWithdrawals = async (req, res) => {
  try {
    const { status = 'Pending', page = 1, limit = 20 } = req.query;
    const filter = { method: { $in: ['jazzcash','easypaisa','paypal','bank'] } };
    if (status !== 'all') filter.status = status;

    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit));
    const skip     = (pageNum - 1) * limitNum;

    const [total, withdrawals] = await Promise.all([
      Transaction.countDocuments(filter),
      Transaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum)
        .populate('user', 'name username email jazzcashNumber easypaisaNumber paypalEmail bankAccountNumber'),
    ]);

    res.json({
      success: true, withdrawals,
      pagination: { total, totalPages: Math.ceil(total/limitNum), currentPage: pageNum },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @PATCH /api/admin/withdrawals/:id/approve
exports.approveWithdrawal = async (req, res) => {
  try {
    const tx = await Transaction.findByIdAndUpdate(req.params.id, { status: 'Completed' }, { new: true });
    if (!tx) return res.status(404).json({ success: false, message: 'Withdrawal not found.' });
    res.json({ success: true, message: 'Withdrawal approved and marked as completed.', transaction: tx });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @PATCH /api/admin/withdrawals/:id/reject
exports.rejectWithdrawal = async (req, res) => {
  try {
    const tx = await Transaction.findById(req.params.id).populate('user');
    if (!tx) return res.status(404).json({ success: false, message: 'Withdrawal not found.' });

    // Refund user wallet
    await User.findByIdAndUpdate(tx.user._id, { $inc: { walletBalance: tx.amount } });
    tx.status = 'Failed';
    await tx.save();

    res.json({ success: true, message: `Withdrawal rejected. Rs ${tx.amount.toLocaleString()} refunded to ${tx.user.name}.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────
// REVIEW MANAGEMENT
// ─────────────────────────────────────────────────────────────────

// @GET /api/admin/reviews
exports.getReviews = async (req, res) => {
  try {
    const { page = 1, limit = 20, minRating, maxRating } = req.query;
    const filter = {};
    if (minRating) filter.rating = { $gte: Number(minRating) };
    if (maxRating) filter.rating = { ...filter.rating, $lte: Number(maxRating) };

    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit));
    const skip     = (pageNum - 1) * limitNum;

    const [total, reviews] = await Promise.all([
      Review.countDocuments(filter),
      Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum)
        .populate('buyer seller', 'name username')
        .populate('gig', 'title'),
    ]);

    res.json({
      success: true, reviews,
      pagination: { total, totalPages: Math.ceil(total/limitNum), currentPage: pageNum },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @DELETE /api/admin/reviews/:id
exports.deleteReview = async (req, res) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Review deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
