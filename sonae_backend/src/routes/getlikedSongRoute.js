const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const getLikedSongController = require('../controllers/getlikedSongController');

router.get('/liked-songs', authMiddleware, getLikedSongController);

module.exports = router;