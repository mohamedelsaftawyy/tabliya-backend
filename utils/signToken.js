const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

// Makes the login token (JWT) after sign-up or login
// The token holds the user's id and role, and is signed with JWT_SECRET from .env
// The signature means nobody can change the token (e.g. role to 'admin') without it being rejected
// expiresIn: the token stops working after JWT_EXPIRES_IN (1h), so the user has to log in again
const signToken = (id, role) =>{
    return jwt.sign({id, role}, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    })
}

module.exports = signToken