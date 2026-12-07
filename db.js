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

// Create Categories Table (Breakfast, Mains, Sandwiches, Desserts, Drinks)
// NAME is UNIQUE so the same category can't be added twice
const createCategoryTable = `CREATE TABLE IF NOT EXISTS CATEGORIES (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        NAME VARCHAR(50) UNIQUE NOT NULL
    );
`;

// Create Menu Items Table (one row per dish)
// CATEGORY_ID links each dish to its category (FOREIGN KEY)
// PRICE is DECIMAL so money is stored exactly (no rounding errors)
// IMAGE stores only the file name, e.g. 'koshari.jpg' (the file is in the frontend images folder)
// IS_AVAILABLE lets the admin mark a dish as sold out without deleting it
const createMenuItemTable = `CREATE TABLE IF NOT EXISTS MENU_ITEMS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        CATEGORY_ID INT NOT NULL,
        NAME VARCHAR(100) NOT NULL,
        DESCRIPTION VARCHAR(255) NULL,
        PRICE DECIMAL(8, 2) NOT NULL,
        IMAGE VARCHAR(255) NULL,
        IS_AVAILABLE BOOLEAN NOT NULL DEFAULT TRUE,
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (CATEGORY_ID) REFERENCES CATEGORIES(ID)
    );
`;

// Create Cart Items Table (dishes a customer picked but has not ordered yet)
// UNIQUE (USER_ID, MENU_ITEM_ID): the same dish appears once per user, adding it again increases QUANTITY
// ON DELETE CASCADE: if the user or the dish is deleted, its cart rows are deleted too
const createCartItemTable = `CREATE TABLE IF NOT EXISTS CART_ITEMS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USER_ID INT NOT NULL,
        MENU_ITEM_ID INT NOT NULL,
        QUANTITY INT NOT NULL DEFAULT 1,
        ADDED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (USER_ID) REFERENCES USERS(ID) ON DELETE CASCADE,
        FOREIGN KEY (MENU_ITEM_ID) REFERENCES MENU_ITEMS(ID) ON DELETE CASCADE,
        UNIQUE (USER_ID, MENU_ITEM_ID)
    );
`;

// Create Orders Table (one row per order)
// TOTAL is calculated by the backend from MENU_ITEMS prices, never sent by the browser
// PAYMENT_METHOD: 'cash' (cash on delivery) or 'card' (simulated online payment, no card data stored)
// STATUS follows the steps the admin moves it through
const createOrderTable = `CREATE TABLE IF NOT EXISTS ORDERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USER_ID INT NOT NULL,
        ORDER_TYPE ENUM('pickup', 'delivery') NOT NULL,
        DELIVERY_ADDRESS VARCHAR(255) NULL,
        PAYMENT_METHOD ENUM('cash', 'card') NOT NULL,
        PAYMENT_STATUS ENUM('pending', 'paid') NOT NULL DEFAULT 'pending',
        STATUS ENUM('received', 'preparing', 'out_for_delivery', 'delivered', 'cancelled') NOT NULL DEFAULT 'received',
        TOTAL DECIMAL(10, 2) NOT NULL,
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (USER_ID) REFERENCES USERS(ID)
    );
`;

// Create Order Items Table (the dishes inside each order)
// PRICE is copied from MENU_ITEMS when ordering, so old orders keep their price if the menu changes
const createOrderItemTable = `CREATE TABLE IF NOT EXISTS ORDER_ITEMS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        ORDER_ID INT NOT NULL,
        MENU_ITEM_ID INT NOT NULL,
        QUANTITY INT NOT NULL,
        PRICE DECIMAL(8, 2) NOT NULL,
        FOREIGN KEY (ORDER_ID) REFERENCES ORDERS(ID) ON DELETE CASCADE,
        FOREIGN KEY (MENU_ITEM_ID) REFERENCES MENU_ITEMS(ID)
    );
`;

// Create Order Status History Table (every status change with its time, used by the tracking page)
const createOrderStatusHistoryTable = `CREATE TABLE IF NOT EXISTS ORDER_STATUS_HISTORY (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        ORDER_ID INT NOT NULL,
        STATUS ENUM('received', 'preparing', 'out_for_delivery', 'delivered', 'cancelled') NOT NULL,
        CHANGED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ORDER_ID) REFERENCES ORDERS(ID) ON DELETE CASCADE
    );
`;

// Create Reservations Table (table bookings)
// STATUS: 'pending' until the admin confirms it; the customer or the admin can cancel it
const createReservationTable = `CREATE TABLE IF NOT EXISTS RESERVATIONS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USER_ID INT NOT NULL,
        RESERVATION_DATE DATE NOT NULL,
        RESERVATION_TIME TIME NOT NULL,
        GUESTS INT NOT NULL,
        NOTES VARCHAR(255) NULL,
        STATUS ENUM('pending', 'confirmed', 'cancelled') NOT NULL DEFAULT 'pending',
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (USER_ID) REFERENCES USERS(ID)
    );
`;

module.exports = {
    db,
    createUserTable,
    createAuthLogTable,
    createCategoryTable,
    createMenuItemTable,
    createCartItemTable,
    createOrderTable,
    createOrderItemTable,
    createOrderStatusHistoryTable,
    createReservationTable
}