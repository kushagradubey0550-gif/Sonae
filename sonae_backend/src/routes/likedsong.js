const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const likedSongController = require('../controllers/likedSongController');


router.post('/:songId', authMiddleware, likedSongController);


module.exports = router;