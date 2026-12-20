
const { db } = require("../config/db");

// CREATE NEW ORDER
const createOrder = async (req, res) => {
    let connection;

    try {
        const {
            items,
            customerName,
            phone,
            deliveryAddress
        } = req.body;

        const userId = req.user.id;

        // CHECK DELIVERY DETAILS
        if (
            !customerName?.trim() ||
            !phone?.trim() ||
            !deliveryAddress?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all delivery details"
            });
        }

        if (!/^[0-9]{10}$/.test(phone.trim())) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit phone number"
            });
        }

        // CHECK EMPTY CART
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        let totalAmount = 0;
        const orderItems = [];

        for (const item of items) {
            const productId = Number(item.productId);
            const quantity = Number(item.quantity);

            if (
                !Number.isInteger(productId) ||
                !Number.isInteger(quantity) ||
                productId <= 0 ||
                quantity <= 0
            ) {
                throw new Error("Invalid product or quantity");
            }

            const [products] = await connection.query(
                "SELECT id, name, price, stock FROM products WHERE id = ? FOR UPDATE",
                [productId]
            );

            if (products.length === 0) {
                throw new Error(`Product ${productId} not found`);
            }

            const product = products[0];

            if (product.stock < quantity) {
                throw new Error(`Insufficient stock for ${product.name}`);
            }

            const price = Number(product.price);

            totalAmount += price * quantity;

            orderItems.push({
                productId,
                quantity,
                price
            });

            await connection.query(
                "UPDATE products SET stock = stock - ? WHERE id = ?",
                [quantity, productId]
            );
        }

        // SAVE ORDER WITH DELIVERY DETAILS
        const [orderResult] = await connection.query(
            `INSERT INTO orders
            (user_id, total_amount, customer_name, phone, delivery_address)
            VALUES (?, ?, ?, ?, ?)`,
            [
                userId,
                totalAmount,
                customerName.trim(),
                phone.trim(),
                deliveryAddress.trim()
            ]
        );

        const orderId = orderResult.insertId;

        // SAVE ORDER ITEMS
        for (const item of orderItems) {
            await connection.query(
                `INSERT INTO order_items
                (order_id, product_id, quantity, price)
                VALUES (?, ?, ?, ?)`,
                [
                    orderId,
                    item.productId,
                    item.quantity,
                    item.price
                ]
            );
        }

        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Order placed successfully!",
            orderId,
            totalAmount
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Order error:", error);

        res.status(400).json({
            success: false,
            message: error.message || "Unable to place order"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// GET USER ORDER HISTORY
const getMyOrders = async (req, res) => {
    try {
        const [orders] = await db.query(
            `SELECT
                o.id AS orderId,
                o.total_amount,
                o.status,
                o.created_at,
                oi.product_id,
                p.name AS productName,
                p.image AS productImage,
                oi.quantity,
                oi.price
            FROM orders o
            JOIN order_items oi ON o.id = oi.order_id
            JOIN products p ON oi.product_id = p.id
            WHERE o.user_id = ?
            ORDER BY o.created_at DESC`,
            [req.user.id]
        );

        res.status(200).json({
            success: true,
            orders
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch order history"
        });
    }
};

module.exports = {
    createOrder,
    getMyOrders
};
