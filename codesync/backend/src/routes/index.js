const router = require('express').Router();
const roomController = require('../controllers/roomController');
const executionController = require('../controllers/executionController');
const { execLimiter } = require('../middleware/rateLimiter');
const { validateExecution } = require('../middleware/validate');

router.get('/health', (_req, res) => res.json({ status: 'ok', ts: Date.now() }));

router.post('/rooms', roomController.createRoom);
router.get('/rooms/:roomId', roomController.getRoom);
router.get('/rooms/:roomId/history', roomController.getRoomHistory);

router.post('/execute', execLimiter, validateExecution, executionController.executeCode);

module.exports = router;
