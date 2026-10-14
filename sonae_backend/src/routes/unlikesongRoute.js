const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const unlikeSongController = require('../controllers/unlikeSongController');

router.delete('/:songId', authMiddleware, unlikeSongController);

module.exports = router;