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

module.exports = {
    updateMyProfile
};