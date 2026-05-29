const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
  destination: { type: String, required: true, lowercase: true },
  type:        { type: String, required: true, enum: ['email', 'phone'] },
  otp:         { type: String, required: true },
  expiresAt:   { type: Date,   required: true },
  used:        { type: Boolean, default: false },
}, { timestamps: true });

// Auto-delete expired OTPs after 15 minutes
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('OTP', otpSchema);
