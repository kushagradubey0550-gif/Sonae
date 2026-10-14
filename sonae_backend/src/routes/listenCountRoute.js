const express = require('express');
const router = express.Router();
const getListenCountController = require('../controllers/listenhistoryCountController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/listen-count/:date', authMiddleware, getListenCountController);

module.exports = router;