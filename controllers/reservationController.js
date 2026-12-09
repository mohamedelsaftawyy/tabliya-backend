// Reservation controller: table bookings
// Customer: book a table, see my bookings, cancel my booking
// Admin: see all bookings, confirm or cancel a booking

const { db } = require('../db');

// Booking times the restaurant offers (every hour from 12:00 to 22:00)
const TIME_SLOTS = ['12:00', '13:00', '14:00', '15:00', '16:00', '17:00',
    '18:00', '19:00', '20:00', '21:00', '22:00'];

// How many bookings the restaurant can take at the same date and time (number of tables)
const TABLES_PER_SLOT = 5;

// Customer: book a table
const createReservation = async (req, res) => {
    const { date, time, notes } = req.body;
    const guests = Number(req.body.guests);

    if (!date || !time || !guests) {
        return res.status(400).json({
            message: "Please provide date, time and number of guests"
        });
    }

    // Date must look like 2026-12-20
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({
            message: "Date must be in the format YYYY-MM-DD"
        });
    }

    if (!TIME_SLOTS.includes(time)) {
        return res.status(400).json({
            message: "Please choose a time between 12:00 and 22:00"
        });
    }

    if (!Number.isSafeInteger(guests) || guests < 1 || guests > 10) {
        return res.status(400).json({
            message: "Guests must be between 1 and 10"
        });
    }

    // The booking must be in the future
    const bookingTime = new Date(date + 'T' + time);
    if (isNaN(bookingTime) || bookingTime <= new Date()) {
        return res.status(400).json({
            message: "Please choose a date and time in the future"
        });
    }

    // NOTES column holds up to 255 characters
    if (notes && notes.length > 255) {
        return res.status(400).json({
            message: "Notes must be 255 characters or less"
        });
    }

    try {
        // 1. The same customer can't book the same slot twice
        const [own] = await db.query(
            `SELECT ID FROM RESERVATIONS
             WHERE USER_ID = ? AND RESERVATION_DATE = ? AND RESERVATION_TIME = ? AND STATUS <> 'cancelled'`,
            [req.user.id, date, time]
        );

        if (own.length > 0) {
            return res.status(409).json({
                message: "You already have a booking at this time"
            });
        }

        // 2. Availability: count the active bookings at this date and time
        const [rows] = await db.query(
            `SELECT COUNT(*) AS BOOKED FROM RESERVATIONS
             WHERE RESERVATION_DATE = ? AND RESERVATION_TIME = ? AND STATUS <> 'cancelled'`,
            [date, time]
        );

        if (rows[0].BOOKED >= TABLES_PER_SLOT) {
            return res.status(409).json({
                message: "No tables left at this time, please choose another time"
            });
        }

        // 3. Save the booking (starts as 'pending')
        const [result] = await db.query(
            "INSERT INTO RESERVATIONS (USER_ID, RESERVATION_DATE, RESERVATION_TIME, GUESTS, NOTES) VALUES (?, ?, ?, ?, ?)",
            [req.user.id, date, time, guests, notes]
        );

        return res.status(201).json({
            message: "Booking request sent, waiting for confirmation",
            data: { id: result.insertId }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Customer: my bookings
// DATE_FORMAT / TIME_FORMAT send the date and time as plain text (e.g. '2026-12-20', '19:00'),
// so the date doesn't shift because of time zones
const getMyReservations = async (req, res) => {
    try {
        const query = `SELECT ID,
            DATE_FORMAT(RESERVATION_DATE, '%Y-%m-%d') AS RESERVATION_DATE,
            TIME_FORMAT(RESERVATION_TIME, '%H:%i') AS RESERVATION_TIME,
            GUESTS, NOTES, STATUS
            FROM RESERVATIONS WHERE USER_ID = ?
            ORDER BY RESERVATION_DATE DESC, RESERVATION_TIME DESC`;
        const [reservations] = await db.query(query, [req.user.id]);

        return res.status(200).json({
            status: "success",
            results: reservations.length,
            data: reservations
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Customer: cancel one of MY bookings ("AND USER_ID = ?" = owner check)
const cancelMyReservation = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid booking ID"
        });
    }

    try {
        const query = `UPDATE RESERVATIONS SET STATUS = 'cancelled'
            WHERE ID = ? AND USER_ID = ? AND STATUS <> 'cancelled'`;
        const [result] = await db.query(query, [id, req.user.id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Booking not found or already cancelled"
            });
        }

        return res.status(200).json({
            message: "Booking cancelled"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: all bookings with the customer's name and phone (JOIN with USERS)
const getAllReservations = async (req, res) => {
    try {
        const query = `SELECT r.ID,
            DATE_FORMAT(r.RESERVATION_DATE, '%Y-%m-%d') AS RESERVATION_DATE,
            TIME_FORMAT(r.RESERVATION_TIME, '%H:%i') AS RESERVATION_TIME,
            r.GUESTS, r.NOTES, r.STATUS, u.NAME AS CUSTOMER, u.PHONE
            FROM RESERVATIONS AS r
            INNER JOIN USERS AS u ON r.USER_ID = u.ID
            ORDER BY r.RESERVATION_DATE, r.RESERVATION_TIME`;
        const [reservations] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: reservations.length,
            data: reservations
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: confirm or cancel a booking
const updateReservationStatus = async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid booking ID"
        });
    }

    if (status !== 'confirmed' && status !== 'cancelled') {
        return res.status(400).json({
            message: "Status must be confirmed or cancelled"
        });
    }

    try {
        const [rows] = await db.query("SELECT STATUS FROM RESERVATIONS WHERE ID = ?", [id]);

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        // A cancelled booking stays cancelled, and the status must actually change
        if (rows[0].STATUS === 'cancelled' || rows[0].STATUS === status) {
            return res.status(400).json({
                message: "Cannot change booking from " + rows[0].STATUS + " to " + status
            });
        }

        await db.query("UPDATE RESERVATIONS SET STATUS = ? WHERE ID = ?", [status, id]);

        return res.status(200).json({
            message: "Booking " + status
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    createReservation,
    getMyReservations,
    cancelMyReservation,
    getAllReservations,
    updateReservationStatus
};