// Menu controller: the dishes and categories
// Public: see the menu, the categories, one dish, and the last viewed dish (tracking cookie)
// Admin: add, edit, mark sold out and delete dishes
const { db } = require('../db');

// Get every dish with its category name (public: used by the menu page)
// INNER JOIN links each dish to its category using CATEGORY_ID
const retrieveAllMenuItems = async (req, res) => {
    try {
        const query = `SELECT m.ID, m.NAME, m.DESCRIPTION, m.PRICE, m.IMAGE, m.IS_AVAILABLE,
            c.NAME AS CATEGORY
            FROM MENU_ITEMS AS m
            INNER JOIN CATEGORIES AS c ON m.CATEGORY_ID = c.ID`;
        const [items] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: items.length,
            data: items
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error'
        });
    }
};

// Get all categories (used for the category buttons on the menu page)
const retrieveCategories = async (req, res) => {
    try {
        const query = "SELECT * FROM CATEGORIES ORDER BY ID";
        const [categories] = await db.query(query);

        return res.status(200).json({
            status: "success",
            results: categories.length,
            data: categories
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error'
        });
    }
};

// Get one dish by its ID, and remember it in a cookie (tracking cookie)
const retrieveMenuItemById = async (req, res) => {
    const id = Number(req.params.id);

    // The ID must be a whole number bigger than 0
    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid menu item ID"
        });
    }

    try {
        const query = `SELECT m.ID, m.NAME, m.DESCRIPTION, m.PRICE, m.IMAGE, m.IS_AVAILABLE,
            c.NAME AS CATEGORY
            FROM MENU_ITEMS AS m
            INNER JOIN CATEGORIES AS c ON m.CATEGORY_ID = c.ID
            WHERE m.ID = ?`;
        const [items] = await db.query(query, [id]);

        if (items.length === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        // Remember the last viewed dish
        res.cookie('lastViewedItem', String(id), {
            maxAge: 24 * 60 * 60 * 1000, // 24 hours
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // true when deployed on HTTPS
            sameSite: 'lax'
        });

        return res.status(200).json({
            data: items[0]
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Get the last dish this browser viewed (read from the lastViewedItem cookie)
const getLastViewedItem = async (req, res) => {
    const id = Number(req.cookies.lastViewedItem);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "No valid last viewed item"
        });
    }

    try {
        const query = "SELECT * FROM MENU_ITEMS WHERE ID = ?";
        const [items] = await db.query(query, [id]);

        if (items.length === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        return res.status(200).json({
            data: items[0]
        });

    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: add a new dish
const createMenuItem = async (req, res) => {
    const { categoryId, name, description, price, image } = req.body;

    if (!categoryId || !name || !price) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    // Price must be a number bigger than 0
    if (isNaN(price) || Number(price) <= 0) {
        return res.status(400).json({
            message: "Price must be a positive number"
        });
    }

    try {
        const query = `INSERT INTO MENU_ITEMS (CATEGORY_ID, NAME, DESCRIPTION, PRICE, IMAGE) VALUES (?, ?, ?, ?, ?)`;
        const [result] = await db.query(query, [categoryId, name, description, price, image]);

        return res.status(201).json({
            message: "Menu item created successfully",
            data: result
        });
    } catch (error) {
        // ER_NO_REFERENCED_ROW_2 = the categoryId does not exist in CATEGORIES (foreign key check)
        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({
                message: "Category does not exist"
            });
        }
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: edit a dish (all fields are sent again)
const updateMenuItem = async (req, res) => {
    const id = Number(req.params.id);
    const { categoryId, name, description, price, image } = req.body;

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid menu item ID"
        });
    }

    if (!categoryId || !name || !price) {
        return res.status(400).json({
            message: "Please provide all required fields"
        });
    }

    if (isNaN(price) || Number(price) <= 0) {
        return res.status(400).json({
            message: "Price must be a positive number"
        });
    }

    try {
        const query = `UPDATE MENU_ITEMS SET CATEGORY_ID = ?, NAME = ?, DESCRIPTION = ?, PRICE = ?, IMAGE = ? WHERE ID = ?`;
        const [result] = await db.query(query, [categoryId, name, description, price, image, id]);

        // affectedRows = 0 means no dish has this ID
        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        return res.status(200).json({
            message: "Menu item updated successfully"
        });
    } catch (error) {
        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({
                message: "Category does not exist"
            });
        }
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: mark a dish as available or sold out
const updateAvailability = async (req, res) => {
    const id = Number(req.params.id);
    const { isAvailable } = req.body;

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid menu item ID"
        });
    }

    // Must be exactly true or false
    if (typeof isAvailable !== 'boolean') {
        return res.status(400).json({
            message: "isAvailable must be true or false"
        });
    }

    try {
        const query = "UPDATE MENU_ITEMS SET IS_AVAILABLE = ? WHERE ID = ?";
        const [result] = await db.query(query, [isAvailable, id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        return res.status(200).json({
            message: isAvailable ? "Menu item is available" : "Menu item marked as sold out"
        });
    } catch (error) {
        return res.status(500).json({
            message: "Database error"
        });
    }
};

// Admin: delete a dish
const deleteMenuItem = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid menu item ID"
        });
    }

    try {
        const query = "DELETE FROM MENU_ITEMS WHERE ID = ?";
        const [result] = await db.query(query, [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Menu item not found"
            });
        }

        return res.status(200).json({
            message: "Menu item deleted successfully"
        });
    } catch (error) {
        // ER_ROW_IS_REFERENCED_2 = MySQL refuses to delete a row that another table still points to
        // Here: ORDER_ITEMS has a foreign key to MENU_ITEMS, so a dish in old orders can't be deleted
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                message: "This item is in past orders, mark it as sold out instead"
            });
        }
        return res.status(500).json({
            message: "Database error"
        });
    }
};

module.exports = {
    retrieveAllMenuItems,
    retrieveCategories,
    retrieveMenuItemById,
    getLastViewedItem,
    createMenuItem,
    updateMenuItem,
    updateAvailability,
    deleteMenuItem
};