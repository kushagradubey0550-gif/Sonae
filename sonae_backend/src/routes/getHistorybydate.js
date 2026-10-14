const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const getlatestHistory = require('../controllers/getHistoryByDateController');

router.get('/:date', authMiddleware, getlatestHistory);

module.exports = router;