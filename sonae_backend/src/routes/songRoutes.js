//Temporary route for testing song creation

const express = require('express');
const router = express.Router();
const {createsonghandler} = require('../controllers/songController');
const authMiddleware = require('../middleware/authMiddleware');
const { songPlaybackHandler } = require('../controllers/songPlaybackController');

router.get('/:songId/playback', authMiddleware, songPlaybackHandler);

router.post('/', createsonghandler);

module.exports = router;