// ==========================================
// controllers/authController.js - Auth Logic
// ==========================================

const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ---- HELPER: Generate JWT Token ----
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },         // Payload: data stored in the token
    process.env.JWT_SECRET, // Secret key to sign the token
    { expiresIn: "7d" }     // Token expires in 7 days
  );
};

// ---- REGISTER A NEW USER ----
// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Check if all required fields are provided
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Please fill in all fields" });
    }

    // Check if user already exists with this email
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    // Create the new user (password will be hashed automatically by model)
    const user = await User.create({
      name,
      email,
      password,
      // Only allow admin role if specifically set (for demo purposes)
      role: role === "admin" ? "admin" : "student",
    });

    // Send back user info and token
    res.status(201).json({
      message: "Registration successful!",
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- LOGIN ----
// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Check if password matches using our model method
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Login successful - send token and user info
    res.json({
      message: "Login successful!",
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- GET CURRENT USER PROFILE ----
// GET /api/auth/me (protected route)
const getMe = async (req, res) => {
  try {
    // req.user is set by the protect middleware
    const user = await User.findById(req.user._id).select("-password");
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

module.exports = { register, login, getMe };
