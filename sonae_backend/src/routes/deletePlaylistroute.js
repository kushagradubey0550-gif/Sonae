const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const deletePlaylist = require('../controllers/deletePlaylistController');

router.delete('/:playlistId', authMiddleware, deletePlaylist);

module.exports = router;