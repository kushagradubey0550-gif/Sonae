const express = require('express');
const router = express.Router();

const searchSongsController = require('../controllers/musicController');

router.get('/search', searchSongsController);

module.exports = router;
