const router = require('express').Router();
const ctrl   = require('../controllers/admin.controller');
const { protect }   = require('../middleware/auth.middleware');
const { adminOnly } = require('../middleware/admin.middleware');

// All admin routes require login + admin flag
router.use(protect, adminOnly);

// Dashboard
router.get('/stats', ctrl.getDashboardStats);

// Users
router.get('/users',              ctrl.getUsers);
router.get('/users/:id',          ctrl.getUserDetail);
router.patch('/users/:id/ban',    ctrl.banUser);
router.patch('/users/:id/unban',  ctrl.unbanUser);
router.patch('/users/:id/verify', ctrl.verifySeller);
router.patch('/users/:id/level',  ctrl.setSellerLevel);

// Gigs
router.get('/gigs',               ctrl.getGigs);
router.patch('/gigs/:id/toggle',  ctrl.toggleGig);
router.delete('/gigs/:id',        ctrl.deleteGig);

// Orders
router.get('/orders',                    ctrl.getOrders);
router.patch('/orders/:id/resolve',      ctrl.resolveDispute);

// Withdrawals
router.get('/withdrawals',                      ctrl.getWithdrawals);
router.patch('/withdrawals/:id/approve',        ctrl.approveWithdrawal);
router.patch('/withdrawals/:id/reject',         ctrl.rejectWithdrawal);

// Reviews
router.get('/reviews',            ctrl.getReviews);
router.delete('/reviews/:id',     ctrl.deleteReview);

module.exports = router;
