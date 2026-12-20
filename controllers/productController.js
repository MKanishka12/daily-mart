
const { db } = require("../config/db");

// GET ALL PRODUCTS
const getAllProducts = async (req, res) => {
    try {
        const [products] = await db.query(
            "SELECT * FROM products ORDER BY id DESC"
        );

        res.status(200).json({
            success: true,
            products
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch products"
        });
    }
};

// ADD PRODUCT
const addProduct = async (req, res) => {
    try {
        const { name, category, description, price, image, stock } = req.body;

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
            [
                name,
                category,
                description || "",
                Number(price),
                image || "",
                Number(stock || 0)
            ]
        );

        res.status(201).json({
            success: true,
            message: "Product added successfully!",
            productId: result.insertId
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to add product"
        });
    }
};

// UPDATE PRODUCT
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, category, description, price, image, stock } = req.body;

        if (!name || !category || price === undefined) {
            return res.status(400).json({
                success: false,
                message: "Name, category and price are required"
            });
        }

        const [result] = await db.query(
            `UPDATE products
            SET name = ?, category = ?, description = ?,
                price = ?, image = ?, stock = ?
            WHERE id = ?`,
            [
                name,
                category,
                description || "",
                Number(price),
                image || "",
                Number(stock || 0),
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Product updated successfully!"
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to update product"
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

        res.status(200).json({
            success: true,
            message: "Product deleted successfully!"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to delete product. It may be linked to an existing order."
        });
    }
};

module.exports = {
    getAllProducts,
    addProduct,
    updateProduct,
    deleteProduct
};
