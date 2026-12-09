// Cart controller: the customer's cart (saved in the CART_ITEMS table)
// View the cart, add a dish, change a quantity, remove a dish
// Every route is for logged-in customers only, and each query uses "USER_ID = ?" so users only touch their own cart
const { db } = require('../db');

// Quantity must be a whole number from 1 to 20
const isValidQuantity = (quantity) => {
    return Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= 20;
};

// Get the logged-in customer's cart
// JOIN with MENU_ITEMS to get the name, price and image of each dish
// req.user.id comes from verifyToken, so a user only ever sees their own cart
const getCart = async (req, res) => {
    try {
        const query = `SELECT c.ID, c.MENU_ITEM_ID, c.QUANTITY,
            m.NAME, m.PRICE, m.IMAGE, m.IS_AVAILABLE
            FROM CART_ITEMS AS c
            INNER JOIN MENU_ITEMS AS m ON c.MENU_ITEM_ID = m.ID
            WHERE c.USER_ID = ?`;
        const [items] = await db.query(query, [req.user.id]);

        // Add up price x quantity for every row
        // forEach runs the code inside { } once for each dish in the items array
        // Number() turns PRICE into a number (MySQL sends DECIMAL values as text)
        let total = 0;
        items.forEach(item => {
            total += Number(item.PRICE) * item.QUANTITY;
        });

        return res.status(200).json({
            status: "success",
            results: items.length,
            total: total.toFixed(2),
            data: items
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error'
        });
    }
};

// Add a dish to the cart (or increase its quantity if it is already there)
const addToCart = async (req, res) => {
    const menuItemId = Number(req.body.menuItemId);
    const quantity = Number(req.body.quantity || 1); // default is 1

    if (!Number.isSafeInteger(menuItemId) || menuItemId <= 0) {
        return res.status(400).json({
            message: "Invalid menu item ID"
        });
    }

    if (!isValidQuantity(quantity)) {
        return res.status(400).json({
            message: "Quantity must be between 1 and 20"
        });
    }

    try {
        // 1. The dish must exist and not be sold out
        const [items] = await db.query("SELECT IS_AVAILABLE FROM MENU_ITEMS WHERE ID = ?", [menuItemId]);

        if (items.length === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        if (!items[0].IS_AVAILABLE) {
            return res.status(400).json({
                message: "This item is sold out"
            });
        }

        // 2. Is this dish already in the user's cart?
        const [existing] = await db.query(
            "SELECT ID, QUANTITY FROM CART_ITEMS WHERE USER_ID = ? AND MENU_ITEM_ID = ?",
            [req.user.id, menuItemId]
        );

        if (existing.length > 0) {
            // Already there -> add to the quantity (still max 20)
            const newQuantity = existing[0].QUANTITY + quantity;

            if (!isValidQuantity(newQuantity)) {
                return res.status(400).json({
                    message: "Quantity must be between 1 and 20"
                });
            }

            await db.query("UPDATE CART_ITEMS SET QUANTITY = ? WHERE ID = ?", [newQuantity, existing[0].ID]);

            return res.status(200).json({
                message: "Cart updated"
            });
        }

        // Not there -> add a new row
        await db.query(
            "INSERT INTO CART_ITEMS (USER_ID, MENU_ITEM_ID, QUANTITY) VALUES (?, ?, ?)",
            [req.user.id, menuItemId, quantity]
        );

        return res.status(201).json({
            message: "Added to cart"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Change the quantity of one cart row
// "AND USER_ID = ?" makes sure users can only change their OWN cart rows
const updateCartItem = async (req, res) => {
    const id = Number(req.params.id);
    const quantity = Number(req.body.quantity);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid cart item ID"
        });
    }

    if (!isValidQuantity(quantity)) {
        return res.status(400).json({
            message: "Quantity must be between 1 and 20"
        });
    }

    try {
        const query = "UPDATE CART_ITEMS SET QUANTITY = ? WHERE ID = ? AND USER_ID = ?";
        const [result] = await db.query(query, [quantity, id, req.user.id]);

        // 0 rows = the row does not exist OR belongs to someone else
        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Cart item not found"
            });
        }

        return res.status(200).json({
            message: "Cart updated"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Remove one dish from the cart (only from the user's own cart)
const removeCartItem = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid cart item ID"
        });
    }

    try {
        const query = "DELETE FROM CART_ITEMS WHERE ID = ? AND USER_ID = ?";
        const [result] = await db.query(query, [id, req.user.id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Cart item not found"
            });
        }

        return res.status(200).json({
            message: "Removed from cart"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem
};