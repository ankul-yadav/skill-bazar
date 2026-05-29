const Order        = require('../models/Order.model');
const Gig          = require('../models/Gig.model');
const User         = require('../models/User.model');
const Transaction  = require('../models/Transaction.model');
const Notification = require('../models/Notification.model');

// Supported promo codes and their discount rates
const PROMO_CODES = {
  SKILL10: 0.10,
  SAVE20:  0.20,
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/orders
// @desc    Place an order — funds are moved to escrow
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.createOrder = async (req, res) => {
  try {
    const { gigId, requirements, promoCode } = req.body;

    const gig = await Gig.findById(gigId).populate('seller');
    if (!gig || !gig.isActive)
      return res.status(404).json({ success: false, message: 'Gig not found or no longer available.' });

    if (gig.seller._id.toString() === req.user._id.toString())
      return res.status(400).json({ success: false, message: 'You cannot purchase your own gig.' });

    // Apply promo code discount if valid
    let discount = 0;
    if (promoCode && PROMO_CODES[promoCode.toUpperCase()]) {
      discount = PROMO_CODES[promoCode.toUpperCase()];
    }

    const finalPrice = Math.round(gig.price * (1 - discount));

    // Verify buyer has sufficient wallet balance
    const buyer = await User.findById(req.user._id);
    if (buyer.walletBalance < finalPrice)
      return res.status(400).json({ success: false, message: 'Insufficient wallet balance.' });

    // Move funds from wallet to escrow
    buyer.walletBalance -= finalPrice;
    buyer.escrowBalance += finalPrice;
    await buyer.save();

    // Create the order
    const order = await Order.create({
      buyer:        req.user._id,
      seller:       gig.seller._id,
      gig:          gigId,
      price:        gig.price,
      finalPrice,
      discount:     discount * 100,
      promoCode:    promoCode || '',
      requirements: requirements || '',
    });

    // Increment gig order count
    gig.orders += 1;
    await gig.save();

    // Notify the seller
    await Notification.create({
      user:    gig.seller._id,
      icon:    '🛒',
      title:   'New Order Received!',
      message: `${buyer.name} has placed an order for "${gig.title}".`,
    });

    // Record the transaction
    await Transaction.create({
      user:   req.user._id,
      type:   'debit',
      amount: finalPrice,
      desc:   `Order placed: ${gig.title}`,
      method: 'escrow',
    });

    res.status(201).json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/orders
// @desc    Get all orders placed by the logged-in buyer
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.getMyOrders = async (req, res) => {
  const orders = await Order.find({ buyer: req.user._id })
    .populate('gig seller')
    .sort({ createdAt: -1 });
  res.json({ success: true, orders });
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/orders/selling
// @desc    Get all orders received by the logged-in seller
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.getSellerOrders = async (req, res) => {
  const orders = await Order.find({ seller: req.user._id })
    .populate('gig buyer')
    .sort({ createdAt: -1 });
  res.json({ success: true, orders });
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PATCH /api/orders/:id/release
// @desc    Buyer releases escrow payment to the seller after delivery
// @access  Private (buyer only)
// ─────────────────────────────────────────────────────────────────────────────
exports.releaseEscrow = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id:    req.params.id,
      buyer:  req.user._id,
      status: { $in: ['In Progress', 'In Escrow'] },
    });

    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    // Mark order as completed
    order.status      = 'Completed';
    order.escrowHeld  = false;
    order.completedAt = new Date();
    await order.save();

    // Credit the seller
    const seller = await User.findById(order.seller);
    seller.walletBalance += order.finalPrice;
    await seller.save();

    // Deduct from buyer escrow
    const buyer = await User.findById(req.user._id);
    buyer.escrowBalance = Math.max(0, buyer.escrowBalance - order.finalPrice);
    await buyer.save();

    // Record transaction and notify seller
    await Transaction.create({
      user:   order.seller,
      type:   'credit',
      amount: order.finalPrice,
      desc:   'Payment received for completed order',
      method: 'escrow',
    });

    await Notification.create({
      user:    order.seller,
      icon:    '💰',
      title:   'Payment Released!',
      message: `Rs ${order.finalPrice.toLocaleString()} has been added to your wallet.`,
    });

    res.json({ success: true, message: 'Escrow payment released successfully.', order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PATCH /api/orders/:id/cancel
// @desc    Cancel an order and refund the buyer
// @access  Private (buyer only)
// ─────────────────────────────────────────────────────────────────────────────
exports.cancelOrder = async (req, res) => {
  try {
    const { reason } = req.body;

    const order = await Order.findOne({
      _id:    req.params.id,
      buyer:  req.user._id,
      status: { $in: ['In Escrow', 'In Progress'] },
    });

    if (!order) return res.status(404).json({ success: false, message: 'Order not found or cannot be cancelled.' });

    order.status       = 'Cancelled';
    order.cancelReason = reason || '';
    await order.save();

    // Refund buyer
    const buyer = await User.findById(req.user._id);
    buyer.walletBalance += order.finalPrice;
    buyer.escrowBalance  = Math.max(0, buyer.escrowBalance - order.finalPrice);
    await buyer.save();

    await Transaction.create({
      user:   req.user._id,
      type:   'credit',
      amount: order.finalPrice,
      desc:   'Refund for cancelled order',
      method: 'wallet',
    });

    res.json({ success: true, message: 'Order cancelled. Refund will be processed within 2-3 business days.', order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PATCH /api/orders/:id/dispute
// @desc    Raise a dispute on an order
// @access  Private (buyer only)
// ─────────────────────────────────────────────────────────────────────────────
exports.raiseDispute = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findOne({ _id: req.params.id, buyer: req.user._id });

    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    order.status        = 'Disputed';
    order.disputeReason = reason || '';
    await order.save();

    res.json({ success: true, message: 'Dispute submitted. Our team will review it within 24-48 hours.', order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
