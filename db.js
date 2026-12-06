const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
dotenv.config();

// One shared connection pool for the whole app 
// Login details come from .env so no password is written in the code
const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
}); // configs

// Create User Table
// EMAIL is UNIQUE -> duplicate sign-ups fail with ER_DUP_ENTRY (we send 409)
// PASSWORD stores the bcrypt hash only, never the real password
// ROLE: new accounts are always 'customer'; the admin is created by the seed script
// IS_ACTIVE: admin can deactivate an account instead of deleting it (keeps its orders)
const createUserTable = `CREATE TABLE IF NOT EXISTS USERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        NAME VARCHAR(100) NOT NULL,
        EMAIL VARCHAR(255) UNIQUE NOT NULL,
        PASSWORD VARCHAR(255) NOT NULL,
        PHONE VARCHAR(20) NULL,
        ADDRESS VARCHAR(255) NULL,
        ROLE ENUM('admin', 'customer') NOT NULL DEFAULT 'customer',
        IS_ACTIVE BOOLEAN NOT NULL DEFAULT TRUE,
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`;

module.exports = {
    db,
    createUserTable
}