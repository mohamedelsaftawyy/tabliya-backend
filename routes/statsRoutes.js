const express = require('express');
const { getStats } = require('../controllers/statsController');
const verifyToken = require('../middleware/verifyToken');
const verifyRole = require('../middleware/verifyRole');

const statsRouter = express.Router();

// Admin only: dashboard numbers
statsRouter.get('/', verifyToken, verifyRole(['admin']), getStats);

module.exports = statsRouter;