const express = require('express');
const { getCountdown } = require('../controllers/countdownController');

const router = express.Router();

// Public: anyone can see the countdown
router.get('/', getCountdown);

module.exports = router;