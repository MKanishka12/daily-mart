
const express = require("express");
const router = express.Router();

const {
    getAllProducts,
    addProduct,
    updateProduct,
    deleteProduct
} = require("../controllers/productController");

const { protect, adminOnly } = require("../middleware/authMiddleware");

// GET ALL PRODUCTS
router.get("/", getAllProducts);

// ADMIN PRODUCT MANAGEMENT
router.post("/", protect, adminOnly, addProduct);
router.put("/:id", protect, adminOnly, updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);

module.exports = router;
