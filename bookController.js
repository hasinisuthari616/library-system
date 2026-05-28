// ==========================================
// middleware/authMiddleware.js - JWT Authentication
// ==========================================

const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ---- PROTECT ROUTE MIDDLEWARE ----
// Add this to any route that requires the user to be logged in
const protect = async (req, res, next) => {
  let token;

  // Check if token exists in the Authorization header
  // Format: "Bearer <token>"
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      // Extract just the token part (remove "Bearer ")
      token = req.headers.authorization.split(" ")[1];

      // Verify the token using our secret key
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Find the user from the token's ID and attach to request
      // We exclude the password field for security
      req.user = await User.findById(decoded.id).select("-password");

      // Move to the next middleware/route handler
      next();
    } catch (error) {
      return res.status(401).json({ message: "Not authorized, token failed" });
    }
  }

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }
};

// ---- ADMIN ONLY MIDDLEWARE ----
// Use AFTER protect() to restrict routes to admins only
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next(); // User is admin, allow access
  } else {
    res.status(403).json({ message: "Access denied. Admins only." });
  }
};

module.exports = { protect, adminOnly };
