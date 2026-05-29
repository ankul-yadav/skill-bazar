const router = require('express').Router();
const ctrl   = require('../controllers/user.controller');
const { protect } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

router.get('/profile',   protect,                      ctrl.getProfile);
router.put('/profile',   protect, upload.single('avatar'), ctrl.updateProfile);
router.get('/analytics', protect,                      ctrl.getAnalytics);

module.exports = router;
