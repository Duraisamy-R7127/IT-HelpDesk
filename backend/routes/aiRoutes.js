const express = require('express');
const { chatWithAssistant, getAiStatus } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');
const { aiChatValidator } = require('../validators/aiValidator');

const router = express.Router();

router.use(protect);

router.get('/status', getAiStatus);
router.post('/chat', aiLimiter, aiChatValidator, validate, chatWithAssistant);

module.exports = router;
