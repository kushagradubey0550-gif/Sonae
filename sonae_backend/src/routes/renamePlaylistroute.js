const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const renamePlaylist = require('../controllers/renamePlaylistController');

router.patch('/:playlistId', authMiddleware, renamePlaylist);

module.exports = router;