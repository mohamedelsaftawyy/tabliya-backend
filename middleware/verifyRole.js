// Checks WHAT the user is allowed to do (authorization)
// Used AFTER verifyToken, e.g. verifyRole(['admin'])
// If the user's role is not in the allowed list -> 403 Forbidden
const verifyRole = (allowedRoles) => {
    return (req, res, next) => {
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Access denied: you do not have permission"
            });
        }

        next();
    };
};

module.exports = verifyRole;