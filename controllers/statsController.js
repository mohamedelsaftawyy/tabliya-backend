// Stats controller: numbers for the admin dashboard
// Total orders, revenue, orders in each status, top 5 dishes, upcoming bookings and customers
// The rows are read from the database, then counted in JavaScript with .length
const { db } = require('../db');

// Admin: dashboard numbers (GET /stats)
const getStats = async (req, res) => {
    try {
        // 1. Orders that are not cancelled -> how many, and the money earned
        const [orders] = await db.query(
            "SELECT TOTAL FROM ORDERS WHERE STATUS <> 'cancelled'"
        );

        // Add up the TOTAL of every order (Number() because MySQL sends DECIMAL as text)
        let revenue = 0;
        orders.forEach(order => {
            revenue += Number(order.TOTAL);
        });

        // 2. How many orders are in each status
        const [allOrders] = await db.query("SELECT STATUS FROM ORDERS");

        // Count them in an object, e.g. { received: 2, delivered: 3 }
        const statusCounts = {};
        allOrders.forEach(order => {
            statusCounts[order.STATUS] = (statusCounts[order.STATUS] || 0) + 1;
        });

        // Turn the object into a list for the frontend, e.g. [{ STATUS: 'received', COUNT: 2 }]
        const ordersByStatus = [];
        for (const status in statusCounts) {
            ordersByStatus.push({ STATUS: status, COUNT: statusCounts[status] });
        }

        // 3. Top 5 dishes by quantity sold (JOIN 3 tables)
        // SUM adds up the quantities, GROUP BY makes one row per dish
        const [topDishes] = await db.query(
            `SELECT m.NAME, SUM(oi.QUANTITY) AS SOLD
             FROM ORDER_ITEMS AS oi
             INNER JOIN MENU_ITEMS AS m ON oi.MENU_ITEM_ID = m.ID
             INNER JOIN ORDERS AS o ON oi.ORDER_ID = o.ID
             WHERE o.STATUS <> 'cancelled'
             GROUP BY m.ID, m.NAME
             ORDER BY SOLD DESC
             LIMIT 5`
        );

        // 4. Upcoming bookings (today or later, not cancelled)
        const [bookings] = await db.query(
            `SELECT ID FROM RESERVATIONS
             WHERE RESERVATION_DATE >= CURDATE() AND STATUS <> 'cancelled'`
        );

        // 5. Customer accounts
        const [customers] = await db.query(
            "SELECT ID FROM USERS WHERE ROLE = 'customer'"
        );

        // .length = how many rows came back
        return res.status(200).json({
            data: {
                totalOrders: orders.length,
                revenue: revenue.toFixed(2),
                upcomingBookings: bookings.length,
                customers: customers.length,
                ordersByStatus: ordersByStatus,
                topDishes: topDishes
            }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    getStats
};