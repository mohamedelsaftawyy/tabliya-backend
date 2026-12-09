const express = require('express');
const {
    updateMyProfile,
    getAllUsers,
    updateUserStatus
} = require('../controllers/userController');
const verifyToken = require('../middleware/verifyToken');
const verifyRole = require('../middleware/verifyRole');

const userRouter = express.Router();

// Every user route needs a logged-in user
userRouter.use(verifyToken);

// Update my own profile (customer or admin)
// '/me' comes BEFORE '/:id' so "me" is not read as an id
userRouter.put('/me', updateMyProfile);

// Admin only
userRouter.get('/', verifyRole(['admin']), getAllUsers);
userRouter.put('/:id/status', verifyRole(['admin']), updateUserStatus);

module.exports = userRouter;