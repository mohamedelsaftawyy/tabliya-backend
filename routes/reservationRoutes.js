const express = require('express');
const {
    createReservation,
    getMyReservations,
    cancelMyReservation,
    getAllReservations,
    updateReservationStatus
} = require('../controllers/reservationController');
const verifyToken = require('../middleware/verifyToken');
const verifyRole = require('../middleware/verifyRole');

const reservationRouter = express.Router();

// Every booking route needs a logged-in user
reservationRouter.use(verifyToken);

// Fixed paths come BEFORE '/:id'
reservationRouter.post('/', verifyRole(['customer']), createReservation);
reservationRouter.get('/', verifyRole(['admin']), getAllReservations);
reservationRouter.get('/my', verifyRole(['customer']), getMyReservations);

reservationRouter.patch('/:id/cancel', verifyRole(['customer']), cancelMyReservation);
reservationRouter.patch('/:id/status', verifyRole(['admin']), updateReservationStatus);

module.exports = reservationRouter;