const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const addsongHandler = require('../controllers/addSongToPlaylistController');

router.post('/:playlistId/songs', authMiddleware, addsongHandler);

module.exports = router;