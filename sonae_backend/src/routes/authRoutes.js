const express = require('express');
const router = express.Router();
const { registerHandler } = require('../controllers/authController');
const { loginHandler } = require('../controllers/authController');

router.post('/register', registerHandler);

router.post('/login', loginHandler);



module.exports = router;