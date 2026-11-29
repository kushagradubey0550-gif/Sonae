const express = require('express');
const router = express.Router();
const { registerHandler } = require('../controllers/authController');
const { loginHandler, meHandler } = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/register', registerHandler);

router.post('/login', loginHandler);

router.get('/me', authMiddleware, meHandler);



module.exports = router;