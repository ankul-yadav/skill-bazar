const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    user:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type:   { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true },
    desc:   { type: String, required: true },
    method: {
      type: String,
      enum: ['jazzcash', 'easypaisa', 'paypal', 'bank', 'wallet', 'escrow', 'reward'],
      default: 'wallet',
    },
    status: { type: String, enum: ['Pending', 'Completed', 'Failed'], default: 'Completed' },
    ref:    { type: String }, // external reference ID
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transaction', transactionSchema);
