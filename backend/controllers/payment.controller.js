const User        = require('../models/User.model');
const Transaction = require('../models/Transaction.model');

const PAYMENT_FIELDS = {
  jazzcash: { field: 'jazzcashNumber', label: 'JazzCash number' },
  easypaisa: { field: 'easypaisaNumber', label: 'EasyPaisa number' },
  paypal: { field: 'paypalEmail', label: 'PayPal email' },
  bank: { field: 'bankAccountNumber', label: 'bank account number' },
};

const validateEmail = (email) => typeof email === 'string' && /\S+@\S+\.\S+/.test(email);

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/payments/transactions
// @desc    Get transaction history for the logged-in user
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.getTransactions = async (req, res) => {
  const transactions = await Transaction.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ success: true, transactions });
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/payments/withdraw
// @desc    Request a withdrawal via JazzCash or EasyPaisa
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.requestWithdrawal = async (req, res) => {
  try {
    const { amount, method } = req.body;

    if (!amount || amount < 500)
      return res.status(400).json({ success: false, message: 'Minimum withdrawal amount is Rs 500.' });

    if (!PAYMENT_FIELDS[method])
      return res.status(400).json({ success: false, message: 'Invalid withdrawal method.' });

    const user = await User.findById(req.user._id);

    if (user.walletBalance < amount)
      return res.status(400).json({ success: false, message: 'Insufficient wallet balance.' });

    const paymentField = PAYMENT_FIELDS[method];
    const accountValue = user[paymentField.field];
    if (!accountValue)
      return res.status(400).json({ success: false, message: `No ${paymentField.label} found. Please save one first.` });

    // Deduct from wallet
    user.walletBalance -= amount;
    await user.save();

    // Record as a pending transaction
    await Transaction.create({
      user:   req.user._id,
      type:   'debit',
      amount,
      desc:   `Withdrawal via ${paymentField.label}`,
      method,
      status: 'Pending',
    });

    res.json({
      success:       true,
      message:       `Rs ${amount.toLocaleString()} withdrawal request submitted. Processing takes 1-2 business days.`,
      walletBalance: user.walletBalance,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   PUT /api/payments/account
// @desc    Save or update JazzCash / EasyPaisa account numbers
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.saveAccount = async (req, res) => {
  try {
    const { jazzcashNumber, easypaisaNumber, paypalEmail, bankAccountNumber } = req.body;
    const user = await User.findById(req.user._id);

    if (jazzcashNumber)  user.jazzcashNumber   = jazzcashNumber;
    if (easypaisaNumber) user.easypaisaNumber  = easypaisaNumber;
    if (paypalEmail) {
      if (!validateEmail(paypalEmail))
        return res.status(400).json({ success: false, message: 'Please enter a valid PayPal email address.' });
      user.paypalEmail = paypalEmail;
    }
    if (bankAccountNumber) user.bankAccountNumber = bankAccountNumber;

    await user.save();
    res.json({ success: true, message: 'Payment account saved successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/payments/balance
// @desc    Get wallet and escrow balances
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.getBalance = async (req, res) => {
  const user = await User.findById(req.user._id).select('walletBalance escrowBalance');
  res.json({ success: true, walletBalance: user.walletBalance, escrowBalance: user.escrowBalance });
};
