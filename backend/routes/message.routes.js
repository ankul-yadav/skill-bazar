const router = require('express').Router();
const ctrl   = require('../controllers/message.controller');
const { protect } = require('../middleware/auth.middleware');

router.get('/conversations', protect, ctrl.getConversations);
router.get('/:userId',       protect, ctrl.getMessages);
router.post('/',             protect, ctrl.sendMessage);

module.exports = router;
