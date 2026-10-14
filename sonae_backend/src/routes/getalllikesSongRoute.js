const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const getLikedSongController = require('../controllers/getalllikeSongController');

router.get('/liked-songs', authMiddleware, getLikedSongController);

module.exports = router;