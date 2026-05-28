// ==========================================
// routes/bookRoutes.js
// ==========================================

const express = require("express");
const router = express.Router();
const {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  getRecommendations,
  trackBookView,
  getCategories,
} = require("../controllers/bookController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// GET /api/books/categories - Get all unique categories
router.get("/categories", getCategories);

// GET /api/books/recommendations - Get recommendations (must be logged in)
router.get("/recommendations", protect, getRecommendations);

// GET /api/books - Get all books (public, supports ?search= and ?category=)
router.get("/", getBooks);

// GET /api/books/:id - Get a single book
router.get("/:id", getBookById);

// POST /api/books/:id/view - Track that a user viewed this book
router.post("/:id/view", protect, trackBookView);

// POST /api/books - Add a new book (Admin only)
router.post("/", protect, adminOnly, createBook);

// PUT /api/books/:id - Update a book (Admin only)
router.put("/:id", protect, adminOnly, updateBook);

// DELETE /api/books/:id - Delete a book (Admin only)
router.delete("/:id", protect, adminOnly, deleteBook);

module.exports = router;
