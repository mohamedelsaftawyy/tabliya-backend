const express = require('express');
const {
    updateMyProfile
} = require('../controllers/userController');
const verifyToken = require('../middleware/verifyToken');

const userRouter = express.Router();

// Every user route needs a logged-in user
userRouter.use(verifyToken);

// Update my own profile (customer or admin)
userRouter.patch('/me', updateMyProfile);

module.exports = userRouter;