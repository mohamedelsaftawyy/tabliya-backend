const jwt = require('jsonwebtoken');
const getFingerprint = require('../utils/fingerprint');

// Checks WHO the user is (authentication)
// Reads the authToken cookie, verifies its signature and expiry,
// checks it is used from the same browser, machine and origin that logged in,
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

        // Make the fingerprint again from THIS request and compare it with the one saved in the token
        // If they are different, the token was copied to another browser, machine or website, so reject it
        if (decoded.fingerprint !== getFingerprint(req)) {
            return res.status(401).json({
                message: "This token can only be used from the browser and device that logged in"
            });
        }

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