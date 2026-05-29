const jwt  = require('jsonwebtoken');
const User = require('../models/User.model');

/**
 * Protect routes — verifies JWT and attaches the user to req.user
 */
exports.protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access denied. Please log in first.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({ success: false, message: 'User not found. Token may be expired.' });
    }

    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
};

/**
 * Restrict access to sellers only
 */
exports.sellerOnly = (req, res, next) => {
  if (req.user.role === 'buyer') {
    return res.status(403).json({ success: false, message: 'Access restricted to sellers only.' });
  }
  next();
};
