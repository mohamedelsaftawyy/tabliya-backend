const express = require('express');            // web framework: makes the server and the routes
const cookieParser = require('cookie-parser');  // reads cookies from requests into req.cookies
const cors = require('cors');                   // lets the frontend (another port) call this API
const dotenv = require('dotenv');               // loads the values from .env into process.env
dotenv.config();

// Routers: each file holds the routes for one feature
const authRouter = require('./routes/authRoutes');
const menuRouter = require('./routes/menuRoutes');
const cartRouter = require('./routes/cartRoutes');
const orderRouter = require('./routes/orderRoutes');
const reservationRouter = require('./routes/reservationRoutes');
const userRouter = require('./routes/userRoutes');
const statsRouter = require('./routes/statsRoutes');
const countdownRoutes = require('./routes/countdownRoutes');

// Create an instance of the Express application
const app = express(); 

// Middleware: runs on every request before the routes, in this order
// 1. Read JSON from the request body into req.body
app.use(express.json());

// 2. CORS: only the frontend address in .env (CLIENT_URL) can call the API
//    credentials: true allows the browser to send and receive cookies
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}));

// 3. Read cookies (e.g. authToken) into req.cookies
app.use(cookieParser());

// Routes: every URL starts with /api/v1 (v1 = version 1 of the API)
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/menu', menuRouter);
app.use('/api/v1/cart', cartRouter);
app.use('/api/v1/orders', orderRouter);
app.use('/api/v1/reservations', reservationRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/stats', statsRouter);
app.use('/api/v1/countdown', countdownRoutes);

// Unknown route -> 404 as JSON (instead of Express's default HTML page)
// It is after all the routes, so it only runs when no route matched
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handler: Express knows it is an error handler because it has 4 parameters
// Catches errors such as broken JSON in the request body and sends a short message
// instead of the full error details (stack trace), which could help an attacker
app.use((err, req, res, next) => {
  console.error(err); // full details stay in the server terminal only
  res.status(err.status || 500).json({
    message: err.status === 400 ? 'Invalid request body' : 'Server error'
  });
});

// Export app so server.js can start it
module.exports = {
  app,
};