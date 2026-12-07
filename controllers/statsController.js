const { db } = require('../db');

// Admin: numbers for the dashboard
// COUNT(*) counts rows, SUM() adds up a column,
// GROUP BY makes one result for each group (e.g. each status),
// COALESCE(x, 0) gives 0 instead of NULL when there are no rows yet
const getStats = async (req, res) => {
    try {
        // Number of orders and money earned (cancelled orders don't count)
        const [totals] = await db.query(
            `SELECT COUNT(*) AS TOTAL_ORDERS, COALESCE(SUM(TOTAL), 0) AS REVENUE
             FROM ORDERS WHERE STATUS <> 'cancelled'`
        );

        // How many orders are in each status
        const [byStatus] = await db.query(
            "SELECT STATUS, COUNT(*) AS COUNT FROM ORDERS GROUP BY STATUS"
        );

        // Top 5 dishes by quantity sold (JOIN 3 tables)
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

        // Upcoming bookings (today or later, not cancelled)
        const [bookings] = await db.query(
            `SELECT COUNT(*) AS UPCOMING FROM RESERVATIONS
             WHERE RESERVATION_DATE >= CURDATE() AND STATUS <> 'cancelled'`
        );

        // Number of customer accounts
        const [customers] = await db.query(
            "SELECT COUNT(*) AS CUSTOMERS FROM USERS WHERE ROLE = 'customer'"
        );

        return res.status(200).json({
            data: {
                totalOrders: totals[0].TOTAL_ORDERS,
                revenue: Number(totals[0].REVENUE).toFixed(2),
                upcomingBookings: bookings[0].UPCOMING,
                customers: customers[0].CUSTOMERS,
                ordersByStatus: byStatus,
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