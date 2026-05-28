// ==========================================
// server.js - Main entry point for backend
// ==========================================

// Load environment variables from .env file
require("dotenv").config();

const express = require("express");
const cors = require("cors"); // Allows frontend to talk to backend
const mongoose = require("mongoose");

// Import route files
const authRoutes = require("./routes/authRoutes");
const bookRoutes = require("./routes/bookRoutes");
const reservationRoutes = require("./routes/reservationRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();

// ---- MIDDLEWARE ----
// Allow requests from any origin (for development)
app.use(cors());
// Parse JSON request bodies
app.use(express.json());

// ---- ROUTES ----
// Each route handles a group of related endpoints
app.use("/api/auth", authRoutes);         // Login, Register
app.use("/api/books", bookRoutes);         // Book CRUD + Search
app.use("/api/reservations", reservationRoutes); // Queue / Reservations
app.use("/api/users", userRoutes);         // User info + dashboard

// ---- ROOT ENDPOINT ----
app.get("/", (req, res) => {
  res.json({ message: "📚 Library API is running!" });
});

// ---- CONNECT TO MONGODB ----
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ Connected to MongoDB");
    // Start server only after DB connection is successful
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection failed:", err.message);
  });
