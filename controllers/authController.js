const bcrypt = require('bcrypt');
const { db } = require('../db');
const dotenv = require('dotenv');
const {
    sanitizeInput,
    validateRequired,
    validateEmail,
    validatePassword
} = require('../utils/validators');
const signToken = require('../utils/signToken');
const logAuthEvent = require('../utils/authLogger');

dotenv.config();

const registerUser = async (req, res) => {
    const { name, email, password, phone, address } = req.body;

    // 1. Clean input
    const cleanName = sanitizeInput(name);
    const cleanEmail = sanitizeInput(email);

    // Do NOT trim or lowercase passwords
    const cleanPassword = password;

    // 2. Check required fields
    const requiredError = validateRequired(
        {
            name: cleanName,
            email: cleanEmail,
            password: cleanPassword
        },
        ['name', 'email', 'password']
    );

    if (requiredError) {
        return res.status(400).json({
            message: requiredError
        });
    }

    // 3. Validate email
    const emailError = validateEmail(cleanEmail);

    if (emailError) {
        return res.status(400).json({
            message: emailError
        });
    }

    // 4. Validate password
    const passwordError = validatePassword(cleanPassword);

    if (passwordError) {
        return res.status(400).json({
            message: passwordError
        });
    }

    // 5. Hash password using bcrypt
    try {
        const hashedPassword = await bcrypt.hash(cleanPassword, 12);

        // 6. Parameterized query
        // New accounts are always 'customer' (the admin is made by the seed script)
        const query = `
            INSERT INTO USERS (NAME, EMAIL, PASSWORD, PHONE, ADDRESS, ROLE)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        const [result] = await db.query(query, [
            cleanName,
            cleanEmail,
            hashedPassword,
            phone,
            address,
            'customer'
        ]);

        // create token
        const token = signToken(result.insertId, 'customer');

        // set token in cookie
        res.cookie('authToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // true when deployed on HTTPS
            sameSite: 'lax',
            maxAge: 60 * 60 * 1000 // 1 hour
        });

        // Security log: successful sign-up
        await logAuthEvent(result.insertId, cleanEmail, 'register', true, req.ip);

        return res.status(201).json({
            message: 'User registered successfully'
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            // Security log: failed sign-up (email already used)
            await logAuthEvent(null, cleanEmail, 'register', false, req.ip);

            return res.status(409).json({
                message: 'Email already exists'
            });
        }

        return res.status(500).json({
            message: 'Registration error'
        });
    }
};

const loginUser = async (req, res) => {
    const { email, password } = req.body;

    const cleanEmail = sanitizeInput(email);

    if (!cleanEmail || !password) {
        return res.status(400).json({
            message: 'Please provide both email and password.'
        });
    }

    // Parameterized query prevents SQL injection
    const query = `
        SELECT * FROM USERS WHERE EMAIL = ?
    `;

    try {
        const [users] = await db.query(query, [
            cleanEmail
        ]);

        if (users.length === 0) {
            // Security log: failed login (no account with this email)
            await logAuthEvent(null, cleanEmail, 'login', false, req.ip);

            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        // Compare entered password with stored hash
        const isMatch = await bcrypt.compare(
            password,
            user.PASSWORD
        );

        if (!isMatch) {
            // Security log: failed login (wrong password)
            await logAuthEvent(user.ID, cleanEmail, 'login', false, req.ip);

            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        // Deactivated accounts can't log in (the admin turned them off)
        // This check is AFTER the password check, so only someone with the right password sees this message
        if (!user.IS_ACTIVE) {
            await logAuthEvent(user.ID, cleanEmail, 'login', false, req.ip);

            return res.status(403).json({
                message: 'This account has been deactivated'
            });
        }

        // create token
        const token = signToken(user.ID, user.ROLE);

        // Set token in cookie
        res.cookie('authToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // true when deployed on HTTPS
            sameSite: 'lax',
            maxAge: 60 * 60 * 1000 // 1 hour
        });

        // Security log: successful login
        await logAuthEvent(user.ID, cleanEmail, 'login', true, req.ip);

        return res.status(200).json({
            message: 'User logged in successfully',
            user: {
                id: user.ID,
                name: user.NAME,
                email: user.EMAIL,
                role: user.ROLE
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Login error'
        });
    }
};

const logoutUser = (req, res) => {
    res.clearCookie('authToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // true when deployed on HTTPS
        sameSite: 'lax'
    });

    return res.status(200).json({
        message: 'User logged out successfully'
    });
};

// Returns the logged-in user's details (used by the frontend to show "Welcome, ...")
// req.user.id comes from verifyToken; the password is never selected
const getMe = async (req, res) => {
    const query = `
        SELECT ID, NAME, EMAIL, PHONE, ADDRESS, ROLE FROM USERS WHERE ID = ?
    `;
    try {
        const [users] = await db.query(query, [req.user.id]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        return res.status(200).json({ user: users[0] });
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getMe
};