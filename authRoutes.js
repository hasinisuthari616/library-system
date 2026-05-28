// ==========================================
// controllers/reservationController.js
// Handles borrowing, queuing, and returning books
// ==========================================

const Reservation = require("../models/Reservation");
const Book = require("../models/Book");
const User = require("../models/User");

// ---- BORROW OR QUEUE A BOOK ----
// POST /api/reservations/borrow/:bookId (protected)
const borrowOrQueueBook = async (req, res) => {
  try {
    const bookId = req.params.bookId;
    const userId = req.user._id;

    // Find the book
    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ message: "Book not found" });

    // Check if user already has an active reservation for this book
    const existingReservation = await Reservation.findOne({
      user: userId,
      book: bookId,
      status: { $in: ["queued", "borrowed"] },
    });

    if (existingReservation) {
      return res.status(400).json({ message: "You already have this book reserved or borrowed" });
    }

    // ---- BOOK IS AVAILABLE: Borrow directly ----
    if (book.availableCopies > 0) {
      // Reduce available copies
      book.availableCopies -= 1;
      book.isAvailable = book.availableCopies > 0;
      await book.save();

      // Set due date to 2 weeks from now
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 14);

      // Create a "borrowed" reservation record
      const reservation = await Reservation.create({
        user: userId,
        book: bookId,
        status: "borrowed",
        borrowedAt: new Date(),
        dueDate,
        queuePosition: 0,
      });

      // Add to user's borrowed books list
      await User.findByIdAndUpdate(userId, {
        $push: { borrowedBooks: bookId },
      });

      return res.status(201).json({
        message: "Book borrowed successfully! Due in 14 days.",
        reservation,
        dueDate,
      });
    }

    // ---- BOOK IS NOT AVAILABLE: Add to Queue ----
    // Count how many people are already in queue for this book
    const queueCount = await Reservation.countDocuments({
      book: bookId,
      status: "queued",
    });

    const reservation = await Reservation.create({
      user: userId,
      book: bookId,
      status: "queued",
      queuePosition: queueCount + 1, // FIFO: joins at the end
    });

    return res.status(201).json({
      message: `Book unavailable. You're #${queueCount + 1} in the queue.`,
      reservation,
      queuePosition: queueCount + 1,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- RETURN A BOOK ----
// PUT /api/reservations/return/:reservationId (protected)
const returnBook = async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.reservationId);

    if (!reservation) {
      return res.status(404).json({ message: "Reservation not found" });
    }

    // Only allow the borrower or admin to return
    if (
      reservation.user.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (reservation.status !== "borrowed") {
      return res.status(400).json({ message: "This book is not currently borrowed" });
    }

    // Update reservation to "returned"
    reservation.status = "returned";
    reservation.returnedAt = new Date();
    await reservation.save();

    // Remove from user's borrowed books
    await User.findByIdAndUpdate(reservation.user, {
      $pull: { borrowedBooks: reservation.book },
    });

    // Increase book's available copies
    const book = await Book.findById(reservation.book);
    book.availableCopies += 1;
    book.isAvailable = true;
    await book.save();

    // ---- PROCESS QUEUE (FIFO) ----
    // Check if anyone is waiting for this book
    const nextInQueue = await Reservation.findOne({
      book: reservation.book,
      status: "queued",
    })
      .sort({ createdAt: 1 }) // Oldest request first (FIFO)
      .populate("user", "name email");

    if (nextInQueue) {
      // Assign the book to the next person in queue
      nextInQueue.status = "borrowed";
      nextInQueue.borrowedAt = new Date();
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 14);
      nextInQueue.dueDate = dueDate;
      nextInQueue.queuePosition = 0;
      await nextInQueue.save();

      // Reduce copies again (given to next person)
      book.availableCopies -= 1;
      book.isAvailable = book.availableCopies > 0;
      await book.save();

      // Add to next user's borrowed books
      await User.findByIdAndUpdate(nextInQueue.user._id, {
        $push: { borrowedBooks: reservation.book },
      });

      // Update queue positions for remaining people
      await Reservation.updateMany(
        { book: reservation.book, status: "queued" },
        { $inc: { queuePosition: -1 } } // Everyone moves up by 1
      );

      return res.json({
        message: "Book returned! Assigned to next person in queue.",
        nextUser: nextInQueue.user.name,
      });
    }

    res.json({ message: "Book returned successfully!" });
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- GET MY RESERVATIONS ----
// GET /api/reservations/my (protected)
const getMyReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find({ user: req.user._id })
      .populate("book") // Fill in book details
      .sort({ createdAt: -1 });

    res.json(reservations);
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- GET ALL RESERVATIONS (Admin only) ----
// GET /api/reservations/all
const getAllReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find()
      .populate("user", "name email role")
      .populate("book", "title author")
      .sort({ createdAt: -1 });

    res.json(reservations);
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

// ---- CANCEL A RESERVATION ----
// DELETE /api/reservations/:id (protected)
const cancelReservation = async (req, res) => {
  try {
    const reservation = await Reservation.findById(req.params.id);

    if (!reservation) {
      return res.status(404).json({ message: "Reservation not found" });
    }

    // Only the user or admin can cancel
    if (
      reservation.user.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Can only cancel queued reservations
    if (reservation.status !== "queued") {
      return res.status(400).json({ message: "Can only cancel queued reservations" });
    }

    reservation.status = "cancelled";
    await reservation.save();

    // Update positions for others still in queue
    await Reservation.updateMany(
      {
        book: reservation.book,
        status: "queued",
        queuePosition: { $gt: reservation.queuePosition },
      },
      { $inc: { queuePosition: -1 } }
    );

    res.json({ message: "Reservation cancelled" });
  } catch (error) {
    res.status(500).json({ message: "Server error: " + error.message });
  }
};

module.exports = {
  borrowOrQueueBook,
  returnBook,
  getMyReservations,
  getAllReservations,
  cancelReservation,
};
