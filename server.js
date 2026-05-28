// ==========================================
// controllers/userController.js
// ==========================================

const User = require("../models/User");
const Reservation = require("../models/Reservation");

// ---- GET ALL USERS (Admin only) ----
// GET /api/users
const getAllUsers = async (req, res) => {
  try {
    // Get all users but exclude their passwords
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- GET USER DASHBOARD DATA ----
// GET /api/users/dashboard (protected)
const getDashboard = async (req, res) => {
  try {
    // Get user's reservations with book details filled in
    const reservations = await Reservation.find({ user: req.user._id })
      .populate("book")
      .sort({ createdAt: -1 });

    // Split reservations by status
    const borrowed = reservations.filter((r) => r.status === "borrowed");
    const queued = reservations.filter((r) => r.status === "queued");
    const history = reservations.filter((r) =>
      ["returned", "cancelled"].includes(r.status)
    );

    res.json({
      borrowed,
      queued,
      history,
      totalBorrowed: borrowed.length,
      totalQueued: queued.length,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- DELETE USER (Admin only) ----
// DELETE /api/users/:id
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ message: "User not found" });

    // Don't allow deleting admin accounts
    if (user.role === "admin") {
      return res.status(400).json({ message: "Cannot delete admin accounts" });
    }

    await user.deleteOne();
    res.json({ message: "User deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

module.exports = { getAllUsers, getDashboard, deleteUser };
