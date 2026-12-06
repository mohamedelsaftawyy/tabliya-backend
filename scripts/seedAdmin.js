const bcrypt = require('bcrypt');
const { db, createUserTable } = require('../db');
const { validatePassword } = require('../utils/validators');
const dotenv = require('dotenv');
dotenv.config();

// Creates the admin account from the values in .env
// The admin's email and password are never written in the code or pushed to GitHub
// Run once with: npm run seed:admin
async function seedAdmin() {
    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
        console.error('ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
        process.exitCode = 1;
        return;
    }

    // The admin password must follow the same strong password policy
    const passwordError = validatePassword(password);
    if (passwordError) {
        console.error(passwordError);
        process.exitCode = 1;
        return;
    }

    try {
        await db.query(createUserTable);

        const hashedPassword = await bcrypt.hash(password, 12);

        const query = `
            INSERT INTO USERS (NAME, EMAIL, PASSWORD, ROLE)
            VALUES (?, ?, ?, ?)
        `;

        await db.query(query, [
            name.trim().toLowerCase(),
            email.trim().toLowerCase(),
            hashedPassword,
            'admin'
        ]);

        console.log('Admin account created.');

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            console.log('Admin account already exists.');
        } else {
            console.error('Error creating admin:', error);
            process.exitCode = 1;
        }
    } finally {
        await db.end();
    }
}

seedAdmin();