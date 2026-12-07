const express = require('express');
const {
    placeOrder,
    getMyOrders,
    getPreference,
    getOrderById,
    getAllOrders,
    updateOrderStatus
} = require('../controllers/orderController');
const verifyToken = require('../middleware/verifyToken');
const verifyRole = require('../middleware/verifyRole');

const orderRouter = express.Router();

// Every order route needs a logged-in user
orderRouter.use(verifyToken);

// Fixed paths come BEFORE '/:id'
orderRouter.post('/', verifyRole(['customer']), placeOrder);
orderRouter.get('/', verifyRole(['admin']), getAllOrders);
orderRouter.get('/my', verifyRole(['customer']), getMyOrders);
orderRouter.get('/preference', verifyRole(['customer']), getPreference);

// Customer (own orders only) or admin (any order)
orderRouter.get('/:id', verifyRole(['customer', 'admin']), getOrderById);

// Admin only: move the order to the next status
orderRouter.patch('/:id/status', verifyRole(['admin']), updateOrderStatus);

module.exports = orderRouter;