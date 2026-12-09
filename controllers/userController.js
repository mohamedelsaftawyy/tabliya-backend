// User controller: profiles and user management
// Logged-in user: update my own name, phone and address
// Admin: see all users, activate or deactivate a customer account

const { db } = require('../db');
const { sanitizeInput } = require('../utils/validators');

// Logged-in user: update my own name, phone and address
// req.user.id comes from the token (verifyToken), so users can only edit themselves
const updateMyProfile = async (req, res) => {
    const { name, phone, address } = req.body;

    if (!name || name.trim().length < 2) {
        return res.status(400).json({
            message: "Name must be at least 2 characters"
        });
    }

    // Phone is optional, but if given it can only have digits, spaces and +
    if (phone && !/^[0-9+ ]{7,20}$/.test(phone)) {
        return res.status(400).json({
            message: "Phone number is not valid"
        });
    }

    if (address && address.length > 255) {
        return res.status(400).json({
            message: "Address must be 255 characters or less"
        });
    }

    try {
        // Same cleaning as sign-up (trim + lowercase)
        const cleanName = sanitizeInput(name);

        const query = "UPDATE USERS SET NAME = ?, PHONE = ?, ADDRESS = ? WHERE ID = ?";
        await db.query(query, [cleanName, phone, address, req.user.id]);

        return res.status(200).json({
            message: "Profile updated"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: list every user (the PASSWORD column is never selected)
const getAllUsers = async (req, res) => {
    try {
        const query = `SELECT ID, NAME, EMAIL, PHONE, ADDRESS, ROLE, IS_ACTIVE, CREATED_AT
            FROM USERS ORDER BY CREATED_AT DESC`;
        const [users] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: users.length,
            data: users
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: activate or deactivate a customer account
// Deactivating keeps the account and its orders, but the user can't log in
const updateUserStatus = async (req, res) => {
    const id = Number(req.params.id);
    const { isActive } = req.body;

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    if (typeof isActive !== 'boolean') {
        return res.status(400).json({
            message: "isActive must be true or false"
        });
    }

    try {
        // "AND ROLE = 'customer'" -> the admin account can't be deactivated
        const query = "UPDATE USERS SET IS_ACTIVE = ? WHERE ID = ? AND ROLE = 'customer'";
        const [result] = await db.query(query, [isActive, id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Customer not found"
            });
        }

        return res.status(200).json({
            message: isActive ? "Account activated" : "Account deactivated"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    updateMyProfile,
    getAllUsers,
    updateUserStatus
};