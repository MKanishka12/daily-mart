
const { db } = require("../config/db");

// ADD NEW PRODUCT
const addProduct = async (req, res) => {
    try {
        const {
            name, category, description, price, image, stock
        } = req.body;

        if (!name || !category || price === undefined) {
            return res.status(400).json({
                success: false,
                message: "Name, category and price are required"
            });
        }

        const [result] = await db.query(
            `INSERT INTO products
            (name, category, description, price, image, stock)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [name, category, description || "", price, image || "", stock || 0]
        );

        res.status(201).json({
            success: true,
            message: "Product added successfully!",
            productId: result.insertId
        });

    } catch (error) {
        console.error("Add product error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to add product"
        });
    }
};


// UPDATE PRODUCT
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            name, category, description, price, image, stock
        } = req.body;

        const [result] = await db.query(
            `UPDATE products
             SET name = ?, category = ?, description = ?,
                 price = ?, image = ?, stock = ?
             WHERE id = ?`,
            [name, category, description, price, image, stock, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.json({
            success: true,
            message: "Product updated successfully!"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Unable to update product"
        });
    }
};


// DELETE PRODUCT
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.query(
            "DELETE FROM products WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.json({
            success: true,
            message: "Product deleted successfully!"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Unable to delete product"
        });
    }
};


// GET ALL ORDERS (ADMIN)
const getAllOrders = async (req, res) => {
    try {
        const [orders] = await db.query(
            `SELECT
                o.id AS orderId,
                o.user_id,
                o.customer_name,
                o.phone,
                o.delivery_address,
                o.total_amount,
                o.status,
                o.created_at,
                oi.product_id,
                p.name AS productName,
                oi.quantity,
                oi.price
            FROM orders o
            LEFT JOIN order_items oi ON o.id = oi.order_id
            LEFT JOIN products p ON oi.product_id = p.id
            ORDER BY o.created_at DESC`
        );

        res.status(200).json({
            success: true,
            orders
        });

    } catch (error) {
        console.error("Get all orders error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch orders"
        });
    }
};

// UPDATE ORDER STATUS (ADMIN)
const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            "PLACED",
            "PROCESSING",
            "SHIPPED",
            "DELIVERED",
            "CANCELLED"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        const [result] = await db.query(
            "UPDATE orders SET status = ? WHERE id = ?",
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        res.json({
            success: true,
            message: "Order status updated successfully!"
        });

    } catch (error) {
        console.error("Update order status error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update order status"
        });
    }
};

// GET TOTAL USERS
const getTotalUsers = async (req, res) => {
    try {

        const [rows] = await db.query(
            "SELECT COUNT(*) AS totalUsers FROM users"
        );

        res.json({
            success: true,
            totalUsers: rows[0].totalUsers
        });

    } catch (error) {

        console.error("Get total users error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch total users"
        });

    }
};

module.exports = {
    addProduct,
    updateProduct,
    deleteProduct,
    getAllOrders,
    updateOrderStatus,
    getTotalUsers

};
