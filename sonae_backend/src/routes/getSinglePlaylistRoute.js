const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const getSinglePlaylistHandler = require('../controllers/getSinglePlaylistController');

router.get('/:playlistId', authMiddleware, getSinglePlaylistHandler);

module.exports = router;