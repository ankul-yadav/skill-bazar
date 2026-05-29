const Gig = require('../models/Gig.model');

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/gigs
// @desc    Fetch all gigs with optional filters and sorting
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.getGigs = async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, delivery, rating, sort } = req.query;
    const filter = { isActive: true };

    if (category && category !== 'all') filter.category = category;
    if (search) filter.$or = [{ title: { $regex: search, $options: 'i' } }];

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (delivery) filter.delivery = { $regex: `^[1-${delivery}]` };
    if (rating)   filter.rating   = { $gte: Number(rating) };

    const sortOptions = {
      rating:     { rating: -1 },
      price_asc:  { price: 1 },
      price_desc: { price: -1 },
      trending:   { views: -1 },
    };
    const sortObj = sortOptions[sort] || { createdAt: -1 };

    const gigs = await Gig.find(filter)
      .sort(sortObj)
      .populate('seller', 'name username avatar isVerified level rating');

    res.json({ success: true, count: gigs.length, gigs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/gigs/trending
// @desc    Fetch top gigs sorted by view count
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.getTrending = async (req, res) => {
  const gigs = await Gig.find({ isActive: true })
    .sort({ views: -1 })
    .limit(6)
    .populate('seller', 'name username avatar isVerified');
  res.json({ success: true, gigs });
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/gigs/recommended
// @desc    Fetch top-rated gigs as AI recommendations
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.getRecommended = async (req, res) => {
  const gigs = await Gig.find({ isActive: true })
    .sort({ rating: -1 })
    .limit(6)
    .populate('seller', 'name username avatar isVerified');
  res.json({ success: true, gigs });
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/gigs/:id
// @desc    Get a single gig by ID and increment its view count
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.getGig = async (req, res) => {
  try {
    const gig = await Gig.findById(req.params.id).populate(
      'seller',
      'name username avatar bio isVerified level rating totalReviews'
    );

    if (!gig) return res.status(404).json({ success: false, message: 'Gig not found.' });

    // Increment view counter
    gig.views += 1;
    await gig.save();

    res.json({ success: true, gig });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/gigs
// @desc    Create a new gig (seller only)
// @access  Private / Seller
// ─────────────────────────────────────────────────────────────────────────────
exports.createGig = async (req, res) => {
  try {
    const { title, description, category, price, delivery, revisions, skills } = req.body;
    const portfolio = req.files ? req.files.map((f) => `/uploads/${f.filename}`) : [];

    const gig = await Gig.create({
      seller: req.user._id,
      title,
      description,
      category,
      price,
      delivery,
      revisions,
      skills:    skills ? JSON.parse(skills) : [],
      portfolio,
    });

    res.status(201).json({ success: true, gig });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PUT /api/gigs/:id
// @desc    Update an existing gig
// @access  Private / Seller (owner only)
// ─────────────────────────────────────────────────────────────────────────────
exports.updateGig = async (req, res) => {
  try {
    const gig = await Gig.findOne({ _id: req.params.id, seller: req.user._id });
    if (!gig) return res.status(404).json({ success: false, message: 'Gig not found or access denied.' });

    Object.assign(gig, req.body);
    await gig.save();

    res.json({ success: true, gig });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   DELETE /api/gigs/:id
// @desc    Delete a gig
// @access  Private / Seller (owner only)
// ─────────────────────────────────────────────────────────────────────────────
exports.deleteGig = async (req, res) => {
  try {
    const gig = await Gig.findOneAndDelete({ _id: req.params.id, seller: req.user._id });
    if (!gig) return res.status(404).json({ success: false, message: 'Gig not found or access denied.' });

    res.json({ success: true, message: 'Gig deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PATCH /api/gigs/:id/click
// @desc    Track a click event on a gig (for CTR analytics)
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.trackClick = async (req, res) => {
  await Gig.findByIdAndUpdate(req.params.id, { $inc: { clicks: 1 } });
  res.json({ success: true });
};
