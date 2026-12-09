const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const { db, createUserTable } = require('../db');
const { sanitizeInput, validatePassword } = require('../utils/validators');

dotenv.config();

// Setup script: creates the first admin account
// Run once with: npm run setup:admin
// The admin's details come from .env, so nothing is written in the code (not hard-coded)
async function setupAdmin() {
    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    // 1. All three values must be in .env
    if (!name || !email || !password) {
        console.log('Please add ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD to the .env file.');
        return;
    }

    // 2. Same strong password rule as sign-up
    const passwordError = validatePassword(password);
    if (passwordError) {
        console.log(passwordError);
        return;
    }

    try {
        // 3. Make sure the USERS table exists
        await db.query(createUserTable);

        // 4. Hash the password (12 rounds, same as sign-up)
        const hashedPassword = await bcrypt.hash(password, 12);

        // 5. Save the admin (role 'admin')
        const query = `
            INSERT INTO USERS (NAME, EMAIL, PASSWORD, ROLE)
            VALUES (?, ?, ?, ?)
        `;
        await db.query(query, [sanitizeInput(name), sanitizeInput(email), hashedPassword, 'admin']);

        console.log('Admin account created.');
    } catch (error) {
        // The email is already in USERS (EMAIL is UNIQUE)
        if (error.code === 'ER_DUP_ENTRY') {
            console.log('Admin account already exists.');
        } else {
            console.error('Could not create the admin account:', error.message);
        }
    } finally {
        // Close the database connection so the script ends
        await db.end();
    }
}

setupAdmin();