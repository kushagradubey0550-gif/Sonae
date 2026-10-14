const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();
const  getPlaylistsHandler  = require('../controllers/getplaylistController');

router.get('/', authMiddleware, getPlaylistsHandler);

module.exports = router;

