// ==========================================
// models/Reservation.js - Reservation/Queue schema
// ==========================================

const mongoose = require("mongoose");

// A reservation is created when a user wants a book that is not available
const reservationSchema = new mongoose.Schema(
  {
    // Which user made this reservation
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Which book is being reserved
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
    },
    // Status tracks where this reservation is in its lifecycle
    status: {
      type: String,
      enum: ["queued", "borrowed", "returned", "cancelled"],
      default: "queued",
      // queued   = waiting in line
      // borrowed = user currently has the book
      // returned = book was returned
      // cancelled = user cancelled or admin removed
    },
    // Position in the queue (1 = next to get the book)
    queuePosition: {
      type: Number,
      default: 0,
    },
    // When the user actually borrowed the book
    borrowedAt: {
      type: Date,
    },
    // When the user returned the book
    returnedAt: {
      type: Date,
    },
    // Due date (2 weeks after borrowing by default)
    dueDate: {
      type: Date,
    },
  },
  {
    timestamps: true, // createdAt = when they joined the queue
  }
);

module.exports = mongoose.model("Reservation", reservationSchema);
