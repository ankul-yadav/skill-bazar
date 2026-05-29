const router = require('express').Router();
const ctrl   = require('../controllers/review.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/',           protect, ctrl.createReview);
router.get('/gig/:gigId',           ctrl.getGigReviews);

module.exports = router;
