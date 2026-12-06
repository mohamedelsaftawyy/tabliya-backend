const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
dotenv.config();

// One shared connection pool for the whole app (Singleton)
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

// Create Auth Logs Table (security logging)
// Every sign-up, login (success AND failure) and logout is saved here
// USER_ID can be NULL: a failed login with an unknown email has no user
// ON DELETE SET NULL: if a user is deleted, their logs are kept
const createAuthLogTable = `CREATE TABLE IF NOT EXISTS AUTH_LOGS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USER_ID INT NULL,
        EMAIL VARCHAR(255) NOT NULL,
        EVENT ENUM('register', 'login', 'logout') NOT NULL,
        SUCCESS BOOLEAN NOT NULL,
        IP_ADDRESS VARCHAR(45) NOT NULL,
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (USER_ID) REFERENCES USERS(ID) ON DELETE SET NULL
    );
`;

module.exports = {
    db,
    createUserTable,
    createAuthLogTable
}