//Temporary route for testing song creation

const express = require('express');
const router = express.Router();
const {createsonghandler} = require('../controllers/songController');

router.post('/', createsonghandler);

module.exports = router;