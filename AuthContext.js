// ==========================================
// pages/BookDetail.js
// Shows full book info + borrow/queue button
// ==========================================

import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchBookById, borrowBook, trackView, fetchBooks } from "../utils/api";
import BookCard from "../components/BookCard";
import "./BookDetail.css";

const BookDetail = () => {
  const { id } = useParams(); // Get book ID from URL
  const { user } = useAuth();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);
  const [related, setRelated] = useState([]); // Similar books
  const [loading, setLoading] = useState(true);
  const [borrowing, setBorrowing] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  // Load book details on mount (or when ID changes)
  useEffect(() => {
    const loadBook = async () => {
      setLoading(true);
      setMessage({ text: "", type: "" });
      try {
        const res = await fetchBookById(id);
        setBook(res.data);

        // Track view for recommendations (only if logged in)
        if (user) {
          trackView(id).catch(() => {}); // Silently ignore errors
        }

        // Load related books (same category)
        const relatedRes = await fetchBooks("", res.data.category);
        setRelated(relatedRes.data.filter((b) => b._id !== id).slice(0, 4));
      } catch (err) {
        setMessage({ text: "Book not found.", type: "error" });
      } finally {
        setLoading(false);
      }
    };

    loadBook();
    window.scrollTo(0, 0); // Scroll to top when navigating
  }, [id, user]);

  // Handle borrow or queue button click
  const handleBorrow = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    setBorrowing(true);
    setMessage({ text: "", type: "" });

    try {
      const res = await borrowBook(id);
      setMessage({ text: res.data.message, type: "success" });

      // Reload book to show updated availability
      const updated = await fetchBookById(id);
      setBook(updated.data);
    } catch (err) {
      setMessage({
        text: err.response?.data?.message || "Failed to borrow book.",
        type: "error",
      });
    } finally {
      setBorrowing(false);
    }
  };

  // Loading state
  if (loading) return <div className="loading">Loading book details...</div>;

  // Error state
  if (!book)
    return (
      <div className="alert alert-error" style={{ marginTop: 20 }}>
        Book not found.
      </div>
    );

  const fallbackImage =
    "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=450&fit=crop";

  return (
    <div className="book-detail-page">
      {/* Back button */}
      <button className="btn btn-outline btn-sm back-btn" onClick={() => navigate(-1)}>
        ← Back
      </button>

      {/* Book main section */}
      <div className="book-detail-main">
        {/* Cover Image */}
        <div className="detail-cover">
          <img
            src={book.imageUrl || fallbackImage}
            alt={book.title}
            onError={(e) => (e.target.src = fallbackImage)}
          />
        </div>

        {/* Book Info */}
        <div className="detail-info">
          <span className="book-category">{book.category}</span>
          <h1 className="detail-title">{book.title}</h1>
          <p className="detail-author">by <strong>{book.author}</strong></p>

          {book.publishedYear && (
            <p className="detail-meta">📅 Published: {book.publishedYear}</p>
          )}
          {book.isbn && (
            <p className="detail-meta">🔖 ISBN: {book.isbn}</p>
          )}

          {/* Availability status */}
          <div className={`detail-availability ${book.isAvailable ? "available" : "unavailable"}`}>
            {book.isAvailable
              ? `✅ Available — ${book.availableCopies} of ${book.totalCopies} copies free`
              : `❌ All copies borrowed — Join queue to reserve`}
          </div>

          {/* Action message */}
          {message.text && (
            <div className={`alert alert-${message.type === "error" ? "error" : "success"}`}>
              {message.text}
            </div>
          )}

          {/* Borrow / Queue Button */}
          {user ? (
            <button
              className={`btn ${book.isAvailable ? "btn-accent" : "btn-primary"}`}
              style={{ marginTop: 16, padding: "12px 28px", fontSize: 16 }}
              onClick={handleBorrow}
              disabled={borrowing}
            >
              {borrowing
                ? "Processing..."
                : book.isAvailable
                ? "📖 Borrow This Book"
                : "🔔 Join Waiting Queue"}
            </button>
          ) : (
            <div style={{ marginTop: 16 }}>
              <p className="alert alert-info">
                <a href="/login" style={{ color: "#1565c0", fontWeight: 600 }}>Sign in</a>
                {" "}to borrow or reserve this book.
              </p>
            </div>
          )}

          {/* Description */}
          <div className="detail-description">
            <h3>About This Book</h3>
            <p>{book.description || "No description available for this book."}</p>
          </div>
        </div>
      </div>

      {/* Related Books Section */}
      {related.length > 0 && (
        <div className="related-section">
          <h2>More in {book.category}</h2>
          <div className="books-grid">
            {related.map((b) => (
              <BookCard key={b._id} book={b} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default BookDetail;
