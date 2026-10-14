const express = require('express');
const router = express.Router();
const {artistHandler} = require('../controllers/artistController');

router.post('/' , artistHandler );

module.exports = router;