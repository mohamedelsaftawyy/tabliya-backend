const express = require('express');
const {
    registerUser, 
    loginUser,
    logoutUser,
    getMe
} = require('../controllers/authController');
const verifyToken = require('../middleware/verifyToken');
const loginLimiter = require('../middleware/loginLimiter');

const authRouter = express.Router();

// Register a new user
authRouter.post('/register', registerUser);

// Login a user (limited to 5 attempts per minute per IP)
authRouter.post('/login', loginLimiter, loginUser);

// Logout a user
authRouter.post('/logout', logoutUser);

// Get the logged-in user (must be logged in)
authRouter.get('/me', verifyToken, getMe);

module.exports = authRouter;