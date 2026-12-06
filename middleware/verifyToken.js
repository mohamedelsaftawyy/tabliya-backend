const jwt = require('jsonwebtoken');

// Checks WHO the user is (authentication)
// Reads the authToken cookie, verifies its signature and expiry,
// then saves the user's id and role in req.user for the next function
const verifyToken = (req, res, next) => {
    const token = req.cookies.authToken;

    if (!token){
        return res.status(401).json({
            message: "Authentication required: No token provided"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = {
            id: decoded.id,
            role: decoded.role
        }

        next();

    } catch (error){
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }

}

module.exports = verifyToken;