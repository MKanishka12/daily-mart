
const express = require("express");
const router = express.Router();

const {
    addProduct,
    updateProduct,
    deleteProduct,
    getAllOrders,
    updateOrderStatus,
    getTotalUsers
} = require("../controllers/adminController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// PRODUCT MANAGEMENT
router.post("/products", protect, adminOnly, addProduct);
router.put("/products/:id", protect, adminOnly, updateProduct);
router.delete("/products/:id", protect, adminOnly, deleteProduct);
router.put("/orders/:id/status", protect, adminOnly, updateOrderStatus);
router.get("/users/count", protect, adminOnly, getTotalUsers);

// ORDER MANAGEMENT
router.get("/orders", protect, adminOnly, getAllOrders);

module.exports = router;
