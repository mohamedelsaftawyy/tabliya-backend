const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();

// Routers
const authRouter = require('./routes/authRoutes');
const menuRouter = require('./routes/menuRoutes');
const cartRouter = require('./routes/cartRoutes');
const orderRouter = require('./routes/orderRoutes');
const reservationRouter = require('./routes/reservationRoutes');
const userRouter = require('./routes/userRoutes');
const statsRouter = require('./routes/statsRoutes');

// Create an instance of the Express application
const app = express(); 

// Use middleware to parse JSON data from request bodies
app.use(express.json());
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}));
app.use(cookieParser());

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/menu', menuRouter);
app.use('/api/v1/cart', cartRouter);
app.use('/api/v1/orders', orderRouter);
app.use('/api/v1/reservations', reservationRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/stats', statsRouter);
// Unknown route -> 404 as JSON (instead of Express's default HTML page)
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

module.exports = {
  app,
};