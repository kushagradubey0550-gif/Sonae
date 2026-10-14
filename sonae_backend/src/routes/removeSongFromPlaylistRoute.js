const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const removeSongFromPlaylist = require('../controllers/removeSongFromPlaylistController');

router.delete('/:playlistId/songs/:songId', authMiddleware, removeSongFromPlaylist);

module.exports = router;