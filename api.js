// ==========================================
// routes/reservationRoutes.js
// ==========================================

const express = require("express");
const router = express.Router();
const {
  borrowOrQueueBook,
  returnBook,
  getMyReservations,
  getAllReservations,
  cancelReservation,
} = require("../controllers/reservationController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// GET /api/reservations/my - Get my reservations (logged in user)
router.get("/my", protect, getMyReservations);

// GET /api/reservations/all - Get all reservations (Admin only)
router.get("/all", protect, adminOnly, getAllReservations);

// POST /api/reservations/borrow/:bookId - Borrow or join queue
router.post("/borrow/:bookId", protect, borrowOrQueueBook);

// PUT /api/reservations/return/:reservationId - Return a book
router.put("/return/:reservationId", protect, returnBook);

// DELETE /api/reservations/:id - Cancel a queue reservation
router.delete("/:id", protect, cancelReservation);

module.exports = router;
