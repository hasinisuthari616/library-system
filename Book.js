// ==========================================
// controllers/bookController.js - Book Logic
// ==========================================

const Book = require("../models/Book");
const User = require("../models/User");

// ---- GET ALL BOOKS (with search & filter) ----
// GET /api/books?search=harry&category=Fiction
const getBooks = async (req, res) => {
  try {
    const { search, category } = req.query;

    // Build a filter object dynamically
    let filter = {};

    if (search) {
      // Search in title, author using case-insensitive regex
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { author: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ];
    }

    if (category && category !== "All") {
      filter.category = { $regex: category, $options: "i" };
    }

    const books = await Book.find(filter).sort({ createdAt: -1 }); // Newest first

    res.json(books);
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- GET SINGLE BOOK ----
// GET /api/books/:id
const getBookById = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    res.json(book);
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- ADD NEW BOOK (Admin only) ----
// POST /api/books
const createBook = async (req, res) => {
  try {
    const { title, author, category, description, imageUrl, totalCopies, isbn, publishedYear } = req.body;

    if (!title || !author || !category) {
      return res.status(400).json({ message: "Title, author, and category are required" });
    }

    const copies = totalCopies || 1;

    const book = await Book.create({
      title,
      author,
      category,
      description,
      imageUrl,
      totalCopies: copies,
      availableCopies: copies,
      isAvailable: copies > 0,
      isbn,
      publishedYear,
    });

    res.status(201).json({ message: "Book added successfully!", book });
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- UPDATE BOOK (Admin only) ----
// PUT /api/books/:id
const updateBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    // Update the book with new data from request body
    const updatedBook = await Book.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true } // Return updated doc
    );

    res.json({ message: "Book updated!", book: updatedBook });
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- DELETE BOOK (Admin only) ----
// DELETE /api/books/:id
const deleteBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    await book.deleteOne();

    res.json({ message: "Book deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- GET RECOMMENDATIONS ----
// GET /api/books/recommendations (protected)
// Simple rule-based: find books in same categories user has viewed
const getRecommendations = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    let recommendedBooks = [];

    if (user.viewHistory && user.viewHistory.length > 0) {
      // Get the last 3 viewed categories
      const recentCategories = user.viewHistory.slice(-3);

      // Find books in those categories (exclude already borrowed)
      recommendedBooks = await Book.find({
        category: { $in: recentCategories },
        _id: { $nin: user.borrowedBooks }, // Exclude books user already has
      }).limit(6);
    }

    // If no history, return popular books (newest added)
    if (recommendedBooks.length === 0) {
      recommendedBooks = await Book.find({ isAvailable: true })
        .sort({ createdAt: -1 })
        .limit(6);
    }

    res.json(recommendedBooks);
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- TRACK BOOK VIEW (for recommendations) ----
// POST /api/books/:id/view (protected)
const trackBookView = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });

    // Add category to user's view history (keep last 10)
    await User.findByIdAndUpdate(req.user._id, {
      $push: {
        viewHistory: {
          $each: [book.category],
          $slice: -10, // Keep only last 10 items
        },
      },
    });

    res.json({ message: "View tracked" });
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- GET ALL CATEGORIES ----
// GET /api/books/categories
const getCategories = async (req, res) => {
  try {
    // Get unique category values from all books
    const categories = await Book.distinct("category");
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

module.exports = {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  getRecommendations,
  trackBookView,
  getCategories,
};
