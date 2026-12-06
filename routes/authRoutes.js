const express = require('express');
const {
    registerUser, 
    loginUser,
    logoutUser,
    getMe
} = require('../controllers/authController');
const verifyToken = require('../middleware/verifyToken');

const authRouter = express.Router();

// Register a new user
authRouter.post('/register', registerUser);

// Login a user
authRouter.post('/login', loginUser);

// Logout a user
authRouter.post('/logout', logoutUser);

// Get the logged-in user (must be logged in)
authRouter.get('/me', verifyToken, getMe);

module.exports = authRouter;