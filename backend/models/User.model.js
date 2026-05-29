const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email:       { type: String, required: true, unique: true, lowercase: true },
    phoneNumber: { type: String, default: '' },
    emailVerified:{ type: Boolean, default: false },
    phoneVerified:{ type: Boolean, default: false },
    password:    { type: String, required: true, minlength: 6 },
    avatar:      { type: String, default: '' },
    bio:      { type: String, default: '' },
    role:     { type: String, enum: ['buyer', 'seller', 'both'], default: 'buyer' },
    skills:   [{ type: String }],

    // Seller info
    isVerified:   { type: Boolean, default: false },
    level:        { type: String, enum: ['New', 'Rising', 'Pro', 'Top Rated'], default: 'New' },
    rating:       { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },

    // Wallet
    walletBalance: { type: Number, default: 0 },
    escrowBalance: { type: Number, default: 0 },

    // Engagement
    loginStreak:        { type: Number, default: 0 },
    lastLoginDate:      { type: Date },
    rewardClaimedToday: { type: Boolean, default: false },
    profileCompletion:  { type: Number, default: 20 },

    // Referral
    referralCode: { type: String, unique: true },
    referredBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Payment accounts
    jazzcashNumber:   { type: String, default: '' },
    easypaisaNumber:  { type: String, default: '' },
    paypalEmail:      { type: String, default: '' },
    bankAccountNumber:{ type: String, default: '' },
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  // Auto-generate referral code for new users
  if (!this.referralCode) {
    this.referralCode = 'SKB' + Math.random().toString(36).substr(2, 6).toUpperCase();
  }
  next();
});

// Compare entered password with hashed password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
