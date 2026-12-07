const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();

// Routers – each line is added when that routes file is created
 const authRouter = require('./routes/authRoutes');
// const userRouter = require('./routes/userRoutes');
 const menuRouter = require('./routes/menuRoutes');
 const cartRouter = require('./routes/cartRoutes');
 const orderRouter = require('./routes/orderRoutes');
 const reservationRouter = require('./routes/reservationRoutes');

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
// app.use('/api/v1/users', userRouter);
 app.use('/api/v1/menu', menuRouter);
 app.use('/api/v1/cart', cartRouter);
 app.use('/api/v1/orders', orderRouter);
 app.use('/api/v1/reservations', reservationRouter);

module.exports = {
  app,
};