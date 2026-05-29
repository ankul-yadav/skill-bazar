const router = require('express').Router();
const ctrl   = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/register',     ctrl.register);
router.post('/login',        ctrl.login);
router.post('/send-otp',     ctrl.sendVerificationOtp);
router.post('/verify-otp',   ctrl.verifyOtp);
router.get('/me',            protect, ctrl.getMe);
router.post('/claim-reward', protect, ctrl.claimDailyReward);

module.exports = router;
