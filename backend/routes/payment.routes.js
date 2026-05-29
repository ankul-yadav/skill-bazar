const router = require('express').Router();
const ctrl   = require('../controllers/payment.controller');
const { protect } = require('../middleware/auth.middleware');

router.get('/transactions', protect, ctrl.getTransactions);
router.get('/balance',      protect, ctrl.getBalance);
router.post('/withdraw',    protect, ctrl.requestWithdrawal);
router.put('/account',      protect, ctrl.saveAccount);

module.exports = router;
