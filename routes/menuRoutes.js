const express = require('express');
const {
    retrieveAllMenuItems,
    retrieveCategories,
    retrieveMenuItemById,
    getLastViewedItem,
    createMenuItem,
    updateMenuItem,
    updateAvailability,
    deleteMenuItem
} = require('../controllers/menuController');
const verifyToken = require('../middleware/verifyToken');
const verifyRole = require('../middleware/verifyRole');

const menuRouter = express.Router();

// Public routes: anyone can see the menu (ordering needs login later)
// Fixed paths come BEFORE '/:id', otherwise Express reads "categories" as an id
menuRouter.get('/', retrieveAllMenuItems);
menuRouter.get('/categories', retrieveCategories);
menuRouter.get('/last-viewed', getLastViewedItem);
menuRouter.get('/:id', retrieveMenuItemById);

// Admin routes: must be logged in (verifyToken) AND be an admin (verifyRole)
menuRouter.post('/', verifyToken, verifyRole(['admin']), createMenuItem);
menuRouter.put('/:id', verifyToken, verifyRole(['admin']), updateMenuItem);
menuRouter.patch('/:id/availability', verifyToken, verifyRole(['admin']), updateAvailability);
menuRouter.delete('/:id', verifyToken, verifyRole(['admin']), deleteMenuItem);

module.exports = menuRouter;