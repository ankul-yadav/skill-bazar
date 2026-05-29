const router = require('express').Router();
const ctrl   = require('../controllers/order.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/',              protect, ctrl.createOrder);
router.get('/',               protect, ctrl.getMyOrders);
router.get('/selling',        protect, ctrl.getSellerOrders);
router.patch('/:id/release',  protect, ctrl.releaseEscrow);
router.patch('/:id/cancel',   protect, ctrl.cancelOrder);
router.patch('/:id/dispute',  protect, ctrl.raiseDispute);

module.exports = router;
