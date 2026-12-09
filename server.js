const { app } = require('./index.js'); // the Express app with all middleware and routes
const { 
  db, 
  createUserTable,
  createCategoryTable,
  createMenuItemTable,
  createCartItemTable,
  createOrderTable,
  createOrderItemTable,
  createOrderStatusHistoryTable,
  createReservationTable } = require('./db.js'); // the connection pool and the CREATE TABLE queries
const dotenv = require('dotenv');
dotenv.config(); // load PORT and HOSTNAME from .env

// Creates the tables (if they don't exist yet), then starts the server
// async so we can use await: each table is made before the next one
async function startServer() {
  try {
    // USERS first: CART_ITEMS, ORDERS and RESERVATIONS have foreign keys that point to USERS
    await db.query(createUserTable);
    console.log('Users table created or already exists.');

    // CATEGORIES before MENU_ITEMS: MENU_ITEMS has a foreign key that points to CATEGORIES
    await db.query(createCategoryTable);
    console.log('Categories table created or already exists.');

    await db.query(createMenuItemTable);
    console.log('Menu items table created or already exists.');

    // CART_ITEMS after USERS and MENU_ITEMS (it points to both)
    await db.query(createCartItemTable);
    console.log('Cart items table created or already exists.');

    // ORDERS before ORDER_ITEMS and ORDER_STATUS_HISTORY (they point to ORDERS)
    await db.query(createOrderTable);
    console.log('Orders table created or already exists.');

    await db.query(createOrderItemTable);
    console.log('Order items table created or already exists.');

    await db.query(createOrderStatusHistoryTable);
    console.log('Order status history table created or already exists.');

    // RESERVATIONS after USERS (it points to USERS)
    await db.query(createReservationTable);
    console.log('Reservations table created or already exists.');

    // Start listening for requests on 127.0.0.1:5000 (values from .env)
    app.listen(process.env.PORT, process.env.HOSTNAME, () => {
      console.log(`Server is running at http://${process.env.HOSTNAME}:${process.env.PORT}`);
    });
  } catch (error) {
    // If MySQL is off or a table fails, show the error and don't start the server
    console.error('Error initializing the database:', error);
    process.exitCode = 1; // 1 = the program ended with an error
    await db.end();       // close the database connections
  }
}

startServer();