const { db } = require('../db');

// Saves one security event (register / login / logout) in the AUTH_LOGS table
const logAuthEvent = async (userId, email, event, success, ip) => {
    const query = `
        INSERT INTO AUTH_LOGS (USER_ID, EMAIL, EVENT, SUCCESS, IP_ADDRESS)
        VALUES (?, ?, ?, ?, ?)
    `;
    await db.query(query, [userId, email, event, success, ip]);
};

module.exports = logAuthEvent;