const User        = require('../models/User.model');
const Gig         = require('../models/Gig.model');
const Transaction = require('../models/Transaction.model');

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/users/profile
// @desc    Get the logged-in user's profile and gig count
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.getProfile = async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  const gigs = await Gig.find({ seller: req.user._id });
  res.json({ success: true, user, gigsCount: gigs.length });
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PUT /api/users/profile
// @desc    Update profile info, skills, and payment account numbers
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.updateProfile = async (req, res) => {
  try {
    const { name, bio, skills, role, jazzcashNumber, easypaisaNumber, paypalEmail, bankAccountNumber } = req.body;
    const user = await User.findById(req.user._id);

    if (name)             user.name             = name;
    if (bio)              user.bio              = bio;
    if (skills)           user.skills           = JSON.parse(skills);
    if (role)             user.role             = role;
    if (jazzcashNumber)   user.jazzcashNumber   = jazzcashNumber;
    if (easypaisaNumber)  user.easypaisaNumber  = easypaisaNumber;
    if (paypalEmail)      user.paypalEmail      = paypalEmail;
    if (bankAccountNumber) user.bankAccountNumber = bankAccountNumber;
    if (req.file)         user.avatar           = `/uploads/${req.file.filename}`;

    // Recalculate profile completion percentage
    let completion = 20;
    if (user.name)   completion += 15;
    if (user.bio)    completion += 15;
    if (user.avatar) completion += 15;
    if (user.skills && user.skills.length > 0) completion += 15;
    if (user.jazzcashNumber || user.easypaisaNumber || user.paypalEmail || user.bankAccountNumber) completion += 20;
    user.profileCompletion = completion;

    await user.save();
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/users/analytics
// @desc    Get seller analytics — views, CTR, gig stats, earnings history
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.getAnalytics = async (req, res) => {
  try {
    const gigs = await Gig.find({ seller: req.user._id });

    const totalViews  = gigs.reduce((sum, g) => sum + g.views, 0);
    const totalClicks = gigs.reduce((sum, g) => sum + g.clicks, 0);
    const ctr         = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : 0;

    // Last 8 credit transactions as weekly earnings data
    const recentEarnings = await Transaction.find({ user: req.user._id, type: 'credit' })
      .sort({ createdAt: -1 })
      .limit(8);

    res.json({
      success: true,
      analytics: {
        totalViews,
        totalClicks,
        ctr,
        gigs,
        weeklyEarnings: recentEarnings,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
