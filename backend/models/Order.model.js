const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    buyer:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    gig:    { type: mongoose.Schema.Types.ObjectId, ref: 'Gig',  required: true },

    // Pricing
    price:      { type: Number, required: true },
    finalPrice: { type: Number, required: true },
    discount:   { type: Number, default: 0 },    // percentage
    promoCode:  { type: String, default: '' },

    // Status
    status: {
      type: String,
      enum: ['In Escrow', 'In Progress', 'Revision', 'Completed', 'Cancelled', 'Disputed'],
      default: 'In Escrow',
    },
    escrowHeld: { type: Boolean, default: true },

    // Delivery & dispute details
    requirements:  { type: String, default: '' },
    deliveryFile:  { type: String, default: '' },
    disputeReason: { type: String, default: '' },
    cancelReason:  { type: String, default: '' },
    completedAt:   { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
