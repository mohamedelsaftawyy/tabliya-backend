const express = require('express');
const {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem
} = require('../controllers/cartController');
const verifyToken = require('../middleware/verifyToken');
const verifyRole = require('../middleware/verifyRole');

const cartRouter = express.Router();

// Every cart route: must be logged in AND be a customer
// router.use() runs these two middlewares before every route below
cartRouter.use(verifyToken, verifyRole(['customer']));

cartRouter.get('/', getCart);
cartRouter.post('/', addToCart);
cartRouter.patch('/:id', updateCartItem);
cartRouter.delete('/:id', removeCartItem);

module.exports = cartRouter;