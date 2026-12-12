# Tabliya Backend

Tabliya is a website for an Egyptian restaurant that sells street food and oriental food.
Customers can see the menu, add food to the cart, order for pickup or delivery, track their order and book a table.
The admin can add and edit the menu, change the order status, confirm bookings, manage users and see the restaurant stats.

This repo is the backend. It is made with Node.js, Express and MySQL.
The frontend is in another repo called tabliya-frontend.

## Packages used
- express: to make the server and the routes
- mysql2: to connect to the MySQL database
- dotenv: to read the settings from the .env file
- cookie-parser: to read the cookies
- cors: to let the frontend talk to the backend
- bcrypt: to hash the passwords
- jsonwebtoken: to make the login token
- express-rate-limit: to stop too many login tries

## How to run it
1. Install Node.js and MySQL
2. In MySQL make the database: CREATE DATABASE tabliya;
3. Run npm install
4. Copy .env.example to a new file called .env and put your own values
5. Run node server.js (this makes the tables)
6. Run npm run setup:admin to make the admin account from the .env file
7. Run scripts/setupMenu.sql in MySQL Workbench to add the categories and the menu
8. The backend works on http://127.0.0.1:5000/api/v1

## Testing with Postman
1. Open Postman and import postman/Tabliya.postman_collection.json
2. Open the Tabliya API collection, go to Variables and add the customer and admin email and password
3. Run the requests folder by folder. Log in first (Auth folder), Postman keeps the login cookie

## Security
- Passwords are hashed with bcrypt
- The login token is saved in an HttpOnly cookie
- The login token only works from the browser, device and website that logged in
- Customers and admin have different permissions
- Customers can only see their own cart, orders and bookings
- All SQL queries use ? to stop SQL injection
- Login is limited to 5 tries per minute
- The admin account is made by a setup script from the .env file, not written in the code
- Errors do not show the server details to the user

## Bonus
- Countdown: GET /api/v1/countdown works out the time left until Avengers: Doomsday opens in Egypt (Wednesday 16 December 2026, 12:00 AM Cairo time) using the server's clock, so the user's device time doesn't change it.
- Token tied to the browser: at login the server hashes the User-Agent, IP and Origin with Node's built-in crypto (utils/fingerprint.js) and saves the hash in the JWT. verifyToken checks it on every request, so a token copied to another browser, device or website gets 401.

## AI use
I used Google Gemini to make the pictures.

## Made by
Mohamed Sherif ElSaftawy
KH5041CMD Internet and Web Technologies