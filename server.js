
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

const { testConnection } = require("./config/db");

const productRoutes = require("./routes/productRoutes");
const authRoutes = require("./routes/authRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");


dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Health Check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "DAILY MART server is running successfully!"
    });
});

// API Routes
app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
    console.log(`DAILY MART running at http://localhost:${PORT}`);
    await testConnection();
});
