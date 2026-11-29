const express = require('express');
const router = express.Router();

const searchSongsController = require('../controllers/musicController');
const authMiddleware = require('../middleware/authMiddleware');
const { discoverHandler, playlistDetailHandler, dailyMixHandler } = require('../controllers/discoverController');

router.get('/search', searchSongsController);
router.get('/discover', discoverHandler);
router.get('/playlists/:playlistId', playlistDetailHandler);
router.get('/mix', authMiddleware, dailyMixHandler);

module.exports = router;
