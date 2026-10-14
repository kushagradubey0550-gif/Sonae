const express = require('express');
const router = express.Router();
const  createPlaylistHandler  = require('../controllers/playlistController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/', authMiddleware, createPlaylistHandler);

module.exports = router;