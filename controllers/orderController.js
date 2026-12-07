const { db } = require('../db');

// Which status can come next, for each order type (admin can't skip steps)
const deliverySteps = {
    received: ['preparing', 'cancelled'],
    preparing: ['out_for_delivery', 'cancelled'],
    out_for_delivery: ['delivered']
};
const pickupSteps = {
    received: ['preparing', 'cancelled'],
    preparing: ['delivered', 'cancelled'] // for pickup, 'delivered' means collected
};

// Customer: turn the cart into an order
const placeOrder = async (req, res) => {
    const { orderType, paymentMethod, address } = req.body;

    if (orderType !== 'pickup' && orderType !== 'delivery') {
        return res.status(400).json({
            message: "Order type must be pickup or delivery"
        });
    }

    if (paymentMethod !== 'cash' && paymentMethod !== 'card') {
        return res.status(400).json({
            message: "Payment method must be cash or card"
        });
    }

    // Delivery needs an address
    if (orderType === 'delivery' && (!address || address.trim() === '')) {
        return res.status(400).json({
            message: "Address is required for delivery"
        });
    }

    try {
        // 1. Read the cart with the CURRENT prices from MENU_ITEMS
        const cartQuery = `SELECT c.MENU_ITEM_ID, c.QUANTITY, m.NAME, m.PRICE, m.IS_AVAILABLE
            FROM CART_ITEMS AS c
            INNER JOIN MENU_ITEMS AS m ON c.MENU_ITEM_ID = m.ID
            WHERE c.USER_ID = ?`;
        const [cartItems] = await db.query(cartQuery, [req.user.id]);

        if (cartItems.length === 0) {
            return res.status(400).json({
                message: "Your cart is empty"
            });
        }

        // 2. Stop if any dish became sold out, and add up the total
        let total = 0;
        for (const item of cartItems) {
            if (!item.IS_AVAILABLE) {
                return res.status(400).json({
                    message: item.NAME + " is sold out, please remove it from your cart"
                });
            }
            total += Number(item.PRICE) * item.QUANTITY;
        }

        // Simulated payment: card is "paid" straight away, cash is paid on delivery
        const paymentStatus = paymentMethod === 'card' ? 'paid' : 'pending';
        const deliveryAddress = orderType === 'delivery' ? address.trim() : null;

        // 3. Transaction: all 4 steps succeed together, or none of them are saved
        // getConnection() takes one connection from the pool so all queries use the same one
        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();

            const orderQuery = `INSERT INTO ORDERS (USER_ID, ORDER_TYPE, DELIVERY_ADDRESS, PAYMENT_METHOD, PAYMENT_STATUS, TOTAL)
                VALUES (?, ?, ?, ?, ?, ?)`;
            const [orderResult] = await connection.query(orderQuery,
                [req.user.id, orderType, deliveryAddress, paymentMethod, paymentStatus, total]);
            const orderId = orderResult.insertId;

            // Copy each cart row into ORDER_ITEMS with the price at this moment
            for (const item of cartItems) {
                await connection.query(
                    "INSERT INTO ORDER_ITEMS (ORDER_ID, MENU_ITEM_ID, QUANTITY, PRICE) VALUES (?, ?, ?, ?)",
                    [orderId, item.MENU_ITEM_ID, item.QUANTITY, item.PRICE]
                );
            }

            // First step in the history
            await connection.query(
                "INSERT INTO ORDER_STATUS_HISTORY (ORDER_ID, STATUS) VALUES (?, 'received')",
                [orderId]
            );

            // Empty the cart
            await connection.query("DELETE FROM CART_ITEMS WHERE USER_ID = ?", [req.user.id]);

            await connection.commit(); // save everything

            // Remember pickup/delivery for next time (preference cookie)
            res.cookie('preferredOrderType', orderType, {
                maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production', // true when deployed on HTTPS
                sameSite: 'lax'
            });

            return res.status(201).json({
                message: "Order placed successfully",
                data: {
                    orderId: orderId,
                    total: total.toFixed(2),
                    paymentStatus: paymentStatus
                }
            });
        } catch (error) {
            await connection.rollback(); // undo everything from this order
            return res.status(500).json({
                message: "Could not place order"
            });
        } finally {
            connection.release(); // give the connection back to the pool
        }
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Customer: list my own orders (newest first)
const getMyOrders = async (req, res) => {
    try {
        const query = `SELECT ID, ORDER_TYPE, STATUS, PAYMENT_METHOD, PAYMENT_STATUS, TOTAL, CREATED_AT
            FROM ORDERS WHERE USER_ID = ? ORDER BY CREATED_AT DESC`;
        const [orders] = await db.query(query, [req.user.id]);

        return res.status(200).json({
            status: "success",
            results: orders.length,
            data: orders
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Customer: read the preferredOrderType cookie (used to pre-select pickup/delivery on checkout)
const getPreference = async (req, res) => {
    const orderType = req.cookies.preferredOrderType;

    if (orderType !== 'pickup' && orderType !== 'delivery') {
        return res.status(200).json({
            data: null
        });
    }

    return res.status(200).json({
        data: orderType
    });
};

// One order with its dishes and status history
// Customers can only open their own orders, the admin can open any order
const getOrderById = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid order ID"
        });
    }

    try {
        let query = "SELECT * FROM ORDERS WHERE ID = ?";
        const params = [id];

        // Owner check for customers (prevents opening other people's orders)
        if (req.user.role !== 'admin') {
            query += " AND USER_ID = ?";
            params.push(req.user.id);
        }

        const [orders] = await db.query(query, params);

        if (orders.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const itemsQuery = `SELECT oi.QUANTITY, oi.PRICE, m.NAME, m.IMAGE
            FROM ORDER_ITEMS AS oi
            INNER JOIN MENU_ITEMS AS m ON oi.MENU_ITEM_ID = m.ID
            WHERE oi.ORDER_ID = ?`;
        const [items] = await db.query(itemsQuery, [id]);

        const historyQuery = `SELECT STATUS, CHANGED_AT FROM ORDER_STATUS_HISTORY
            WHERE ORDER_ID = ? ORDER BY CHANGED_AT, ID`;
        const [history] = await db.query(historyQuery, [id]);

        return res.status(200).json({
            data: {
                order: orders[0],
                items: items,
                history: history
            }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: list every order with the customer's name (JOIN with USERS)
const getAllOrders = async (req, res) => {
    try {
        const query = `SELECT o.ID, o.ORDER_TYPE, o.STATUS, o.PAYMENT_METHOD, o.PAYMENT_STATUS,
            o.TOTAL, o.DELIVERY_ADDRESS, o.CREATED_AT, u.NAME AS CUSTOMER, u.PHONE
            FROM ORDERS AS o
            INNER JOIN USERS AS u ON o.USER_ID = u.ID
            ORDER BY o.CREATED_AT DESC`;
        const [orders] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: orders.length,
            data: orders
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: move an order to its next status
const updateOrderStatus = async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid order ID"
        });
    }

    try {
        const [orders] = await db.query("SELECT ORDER_TYPE, STATUS FROM ORDERS WHERE ID = ?", [id]);

        if (orders.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const order = orders[0];

        // Pick the right list of steps, then check this move is allowed
        const steps = order.ORDER_TYPE === 'delivery' ? deliverySteps : pickupSteps;
        const allowed = steps[order.STATUS] || []; // delivered/cancelled -> nothing allowed

        if (!allowed.includes(status)) {
            return res.status(400).json({
                message: "Cannot change status from " + order.STATUS + " to " + status
            });
        }

        await db.query("UPDATE ORDERS SET STATUS = ? WHERE ID = ?", [status, id]);
        await db.query("INSERT INTO ORDER_STATUS_HISTORY (ORDER_ID, STATUS) VALUES (?, ?)", [id, status]);

        // Cash is paid when the order is delivered/collected
        if (status === 'delivered') {
            await db.query("UPDATE ORDERS SET PAYMENT_STATUS = 'paid' WHERE ID = ?", [id]);
        }

        return res.status(200).json({
            message: "Order status updated to " + status
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    placeOrder,
    getMyOrders,
    getPreference,
    getOrderById,
    getAllOrders,
    updateOrderStatus
};