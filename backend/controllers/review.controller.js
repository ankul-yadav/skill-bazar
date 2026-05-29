const Review = require('../models/Review.model');
const Gig    = require('../models/Gig.model');
const Order  = require('../models/Order.model');
const User   = require('../models/User.model');

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/reviews
// @desc    Submit a review for a completed order
// @access  Private (buyer only)
// ─────────────────────────────────────────────────────────────────────────────
exports.createReview = async (req, res) => {
  try {
    const { orderId, rating, comment } = req.body;

    // Verify the order belongs to the buyer and is completed
    const order = await Order.findOne({ _id: orderId, buyer: req.user._id, status: 'Completed' });
    if (!order)
      return res.status(400).json({ success: false, message: 'Order not found or not yet completed.' });

    const review = await Review.create({
      gig:     order.gig,
      order:   orderId,
      buyer:   req.user._id,
      seller:  order.seller,
      rating,
      comment,
    });

    // Recalculate gig average rating
    const gig = await Gig.findById(order.gig);
    gig.rating       = (gig.rating * gig.totalReviews + rating) / (gig.totalReviews + 1);
    gig.totalReviews += 1;
    await gig.save();

    // Recalculate seller average rating
    const seller = await User.findById(order.seller);
    seller.rating       = (seller.rating * seller.totalReviews + rating) / (seller.totalReviews + 1);
    seller.totalReviews += 1;
    await seller.save();

    res.status(201).json({ success: true, review });
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ success: false, message: 'A review for this order already exists.' });
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/reviews/gig/:gigId
// @desc    Get all reviews for a specific gig
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.getGigReviews = async (req, res) => {
  const reviews = await Review.find({ gig: req.params.gigId })
    .populate('buyer', 'name username avatar')
    .sort({ createdAt: -1 });
  res.json({ success: true, reviews });
};
