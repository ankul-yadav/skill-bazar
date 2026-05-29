const User         = require('../models/User.model');
const OTP          = require('../models/OTP.model');
const jwt          = require('jsonwebtoken');
const emailService = require('../services/email.service');

// Helper: generate a signed JWT
const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

const sendVerificationOtpTo = async ({ destination, type, user }) => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  await OTP.create({ destination: destination.toLowerCase(), type, otp, expiresAt: new Date(Date.now() + 10 * 60 * 1000) });

  if (type === 'email') {
    await emailService.sendVerificationEmail(user, otp);
  } else {
    console.log(`📱 SMS OTP for ${destination}: ${otp}`);
  }
  return otp;
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.register = async (req, res) => {
  try {
    const { name, username, email, password, role, referralCode, phoneNumber } = req.body;

    // Check for duplicate email or username
    if (await User.findOne({ email }))
      return res.status(400).json({ success: false, message: 'This email address is already registered.' });

    if (await User.findOne({ username }))
      return res.status(400).json({ success: false, message: 'This username is already taken.' });

    // Handle referral bonus
    let referredBy = null;
    if (referralCode) {
      const referrer = await User.findOne({ referralCode });
      if (referrer) {
        referredBy = referrer._id;
        // Award Rs 500 bonus to the referrer
        referrer.walletBalance += 500;
        await referrer.save();
      }
    }

    const user = await User.create({
      name,
      username,
      email,
      phoneNumber: phoneNumber || '',
      password,
      role: role || 'both',
      referredBy,
      emailVerified: false,
      phoneVerified: false,
    });

    // Award Rs 500 signup bonus to the referred user
    if (referredBy) {
      user.walletBalance = 500;
      await user.save();
    }

    try {
      await sendVerificationOtpTo({ destination: user.email, type: 'email', user });
      if (user.phoneNumber) {
        await sendVerificationOtpTo({ destination: user.phoneNumber, type: 'phone', user });
      }
    } catch (err) {
      console.warn('Verification OTP send failed:', err.message);
    }

    res.status(201).json({
      success: true,
      token: signToken(user._id),
      user: {
        id:            user._id,
        name:          user.name,
        username:      user.username,
        email:         user.email,
        phoneNumber:   user.phoneNumber,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
        role:          user.role,
        walletBalance: user.walletBalance,
        referralCode:  user.referralCode,
      },
      verificationPending: {
        email: true,
        phone: !!user.phoneNumber,
      },
      message: 'Account created. Verification codes have been sent to your email and phone.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/send-otp
// @desc    Send verification OTP to email or phone
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.sendVerificationOtp = async (req, res) => {
  try {
    const { destination, type } = req.body;
    if (!destination || !type || !['email', 'phone'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Destination and type are required.' });
    }

    const search = type === 'email' ? { email: destination.toLowerCase() } : { phoneNumber: destination };
    const user = await User.findOne(search);
    if (!user) return res.status(404).json({ success: false, message: 'No user found with that contact.' });

    await sendVerificationOtpTo({ destination, type, user });
    res.json({ success: true, message: `Verification code sent to your ${type}.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/verify-otp
// @desc    Verify email or phone OTP and update user status
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.verifyOtp = async (req, res) => {
  try {
    const { destination, type, otp } = req.body;
    if (!destination || !type || !otp || !['email', 'phone'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Destination, type, and OTP are required.' });
    }

    const destinationLower = destination.toLowerCase();
    const otpRecord = await OTP.findOne({ destination: destinationLower, type, otp, used: false, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 });
    if (!otpRecord) return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });

    otpRecord.used = true;
    await otpRecord.save();

    const search = type === 'email' ? { email: destinationLower } : { phoneNumber: destination };
    const user = await User.findOne(search);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    if (type === 'email') user.emailVerified = true;
    if (type === 'phone') user.phoneVerified = true;
    await user.save();

    res.json({ success: true, message: `${type === 'email' ? 'Email' : 'Phone'} verified successfully.`, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/login
// @desc    Log in a user and return a JWT
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Update login streak and reset daily reward flag if it is a new day
    const today     = new Date().toDateString();
    const lastLogin = user.lastLoginDate ? new Date(user.lastLoginDate).toDateString() : null;

    if (lastLogin !== today) {
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      user.loginStreak        = lastLogin === yesterday ? user.loginStreak + 1 : 1;
      user.lastLoginDate      = new Date();
      user.rewardClaimedToday = false;
    }

    await user.save();

    res.json({
      success: true,
      token: signToken(user._id),
      user: {
        id:                 user._id,
        name:               user.name,
        username:           user.username,
        email:              user.email,
        phoneNumber:        user.phoneNumber,
        emailVerified:      user.emailVerified,
        phoneVerified:      user.phoneVerified,
        role:               user.role,
        walletBalance:      user.walletBalance,
        escrowBalance:      user.escrowBalance,
        loginStreak:        user.loginStreak,
        rewardClaimedToday: user.rewardClaimedToday,
        referralCode:       user.referralCode,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/auth/me
// @desc    Get currently authenticated user
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  res.json({ success: true, user });
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/auth/claim-reward
// @desc    Claim the daily Rs 50 login reward
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.claimDailyReward = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user.rewardClaimedToday) {
      return res.status(400).json({ success: false, message: 'You have already claimed your daily reward today.' });
    }

    user.walletBalance      += 50;
    user.rewardClaimedToday  = true;
    await user.save();

    res.json({
      success:       true,
      message:       'Rs 50 daily reward credited to your wallet!',
      walletBalance: user.walletBalance,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
