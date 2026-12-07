const { app } = require('./index.js');
const { 
  db, 
  createUserTable,
  createAuthLogTable,
  createCategoryTable,
  createMenuItemTable,
  createCartItemTable,
  createOrderTable,
  createOrderItemTable,
  createOrderStatusHistoryTable,
createReservationTable } = require('./db.js');
const dotenv = require('dotenv');
dotenv.config();

async function startServer() {
  try {
    // USERS first: AUTH_LOGS has a foreign key that points to USERS
    await db.query(createUserTable);
    console.log('Users table created or already exists.');

    await db.query(createAuthLogTable);
    console.log('Auth logs table created or already exists.');

    // CATEGORIES before MENU_ITEMS: MENU_ITEMS has a foreign key that points to CATEGORIES
    await db.query(createCategoryTable);
    console.log('Categories table created or already exists.');

    await db.query(createMenuItemTable);
    console.log('Menu items table created or already exists.');

        // CART_ITEMS last: it points to USERS and MENU_ITEMS
    await db.query(createCartItemTable);
    console.log('Cart items table created or already exists.');

        // ORDERS before ORDER_ITEMS and ORDER_STATUS_HISTORY (they point to ORDERS)
    await db.query(createOrderTable);
    console.log('Orders table created or already exists.');

    await db.query(createOrderItemTable);
    console.log('Order items table created or already exists.');

    await db.query(createOrderStatusHistoryTable);
    console.log('Order status history table created or already exists.');

        await db.query(createReservationTable);
    console.log('Reservations table created or already exists.');

    app.listen(process.env.PORT, process.env.HOSTNAME, () => {
      console.log(`Server is running at http://${process.env.HOSTNAME}:${process.env.PORT}`);
    });
  } catch (error) {
    console.error('Error initializing the database:', error);
    process.exitCode = 1;
    await db.end(); 
  }
}

startServer();