const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const addHistory = require('../controllers/histroyController');

router.post('/history/:songId',authMiddleware , addHistory);

module.exports = router;