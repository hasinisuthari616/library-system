// ==========================================
// routes/userRoutes.js
// ==========================================

const express = require("express");
const router = express.Router();
const { getAllUsers, getDashboard, deleteUser } = require("../controllers/userController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// GET /api/users/dashboard - Get logged-in user's dashboard data
router.get("/dashboard", protect, getDashboard);

// GET /api/users - Get all users (Admin only)
router.get("/", protect, adminOnly, getAllUsers);

// DELETE /api/users/:id - Delete a user (Admin only)
router.delete("/:id", protect, adminOnly, deleteUser);

module.exports = router;
