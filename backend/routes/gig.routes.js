const router = require('express').Router();
const ctrl   = require('../controllers/gig.controller');
const { protect, sellerOnly } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

router.get('/',            ctrl.getGigs);
router.get('/trending',    ctrl.getTrending);
router.get('/recommended', ctrl.getRecommended);
router.get('/:id',         ctrl.getGig);
router.post('/',           protect, sellerOnly, upload.array('portfolio', 5), ctrl.createGig);
router.put('/:id',         protect, sellerOnly, ctrl.updateGig);
router.delete('/:id',      protect, sellerOnly, ctrl.deleteGig);
router.patch('/:id/click',                      ctrl.trackClick);

module.exports = router;
