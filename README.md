// ==========================================
// pages/UserDashboard.js
// Student view: borrowed, queued, recommendations
// ==========================================

import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  fetchDashboard,
  returnBook,
  cancelReservation,
  fetchRecommendations,
} from "../utils/api";
import "./UserDashboard.css";

const UserDashboard = () => {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [activeTab, setActiveTab] = useState("borrowed");
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState("");

  // Load dashboard data
  const loadData = async () => {
    try {
      const [dashRes, recRes] = await Promise.all([
        fetchDashboard(),
        fetchRecommendations(),
      ]);
      setDashboard(dashRes.data);
      setRecommendations(recRes.data);
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handle returning a book
  const handleReturn = async (reservationId) => {
    if (!window.confirm("Return this book?")) return;
    try {
      const res = await returnBook(reservationId);
      setActionMsg(res.data.message);
      loadData(); // Reload to refresh the list
    } catch (err) {
      setActionMsg(err.response?.data?.message || "Return failed.");
    }
  };

  // Handle cancelling a queue reservation
  const handleCancel = async (reservationId) => {
    if (!window.confirm("Cancel your reservation?")) return;
    try {
      await cancelReservation(reservationId);
      setActionMsg("Reservation cancelled.");
      loadData();
    } catch (err) {
      setActionMsg(err.response?.data?.message || "Cancel failed.");
    }
  };

  // Format date nicely
  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric", month: "short", day: "numeric",
    });
  };

  // Check if a book is overdue
  const isOverdue = (dueDate) => dueDate && new Date(dueDate) < new Date();

  if (loading) return <div className="loading">Loading your dashboard...</div>;

  return (
    <div className="dashboard-page">
      {/* Welcome Header */}
      <div className="dashboard-header">
        <div>
          <h1>My Dashboard</h1>
          <p className="page-subtitle">Welcome back, {user?.name}!</p>
        </div>
        <div className="stats-row">
          <div className="stat-box">
            <span className="stat-number">{dashboard?.totalBorrowed || 0}</span>
            <span className="stat-label">Borrowed</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">{dashboard?.totalQueued || 0}</span>
            <span className="stat-label">In Queue</span>
          </div>
        </div>
      </div>

      {/* Action message (success/error) */}
      {actionMsg && (
        <div className="alert alert-success" style={{ marginBottom: 16 }}>
          {actionMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === "borrowed" ? "active" : ""}`}
          onClick={() => setActiveTab("borrowed")}
        >
          📖 Borrowed ({dashboard?.borrowed?.length || 0})
        </button>
        <button
          className={`tab-btn ${activeTab === "queued" ? "active" : ""}`}
          onClick={() => setActiveTab("queued")}
        >
          ⏳ In Queue ({dashboard?.queued?.length || 0})
        </button>
        <button
          className={`tab-btn ${activeTab === "history" ? "active" : ""}`}
          onClick={() => setActiveTab("history")}
        >
          📋 History ({dashboard?.history?.length || 0})
        </button>
        <button
          className={`tab-btn ${activeTab === "recommendations" ? "active" : ""}`}
          onClick={() => setActiveTab("recommendations")}
        >
          ⭐ For You ({recommendations?.length || 0})
        </button>
      </div>

      {/* ---- TAB: BORROWED BOOKS ---- */}
      {activeTab === "borrowed" && (
        <div className="card">
          {dashboard?.borrowed?.length === 0 ? (
            <div className="empty-state">
              <div className="emoji">📚</div>
              <h3>No books borrowed</h3>
              <p>Browse our collection and borrow a book!</p>
              <Link to="/" className="btn btn-primary" style={{ marginTop: 12 }}>
                Browse Books
              </Link>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Borrowed On</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.borrowed.map((r) => (
                  <tr key={r._id}>
                    <td>
                      <Link to={`/books/${r.book?._id}`} className="book-link">
                        <strong>{r.book?.title}</strong>
                        <br />
                        <small style={{ color: "var(--text-light)" }}>by {r.book?.author}</small>
                      </Link>
                    </td>
                    <td>{formatDate(r.borrowedAt)}</td>
                    <td style={{ color: isOverdue(r.dueDate) ? "var(--danger)" : "inherit" }}>
                      {formatDate(r.dueDate)}
                      {isOverdue(r.dueDate) && " ⚠️ Overdue"}
                    </td>
                    <td>
                      <span className="badge badge-info">Borrowed</span>
                    </td>
                    <td>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => handleReturn(r._id)}
                      >
                        Return
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ---- TAB: QUEUED BOOKS ---- */}
      {activeTab === "queued" && (
        <div className="card">
          {dashboard?.queued?.length === 0 ? (
            <div className="empty-state">
              <div className="emoji">✅</div>
              <h3>No books in queue</h3>
              <p>You're not waiting for any books right now.</p>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Queued On</th>
                  <th>Queue Position</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.queued.map((r) => (
                  <tr key={r._id}>
                    <td>
                      <Link to={`/books/${r.book?._id}`} className="book-link">
                        <strong>{r.book?.title}</strong>
                        <br />
                        <small style={{ color: "var(--text-light)" }}>by {r.book?.author}</small>
                      </Link>
                    </td>
                    <td>{formatDate(r.createdAt)}</td>
                    <td>
                      <span className="badge badge-warning">
                        #{r.queuePosition} in line
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleCancel(r._id)}
                      >
                        Cancel
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ---- TAB: HISTORY ---- */}
      {activeTab === "history" && (
        <div className="card">
          {dashboard?.history?.length === 0 ? (
            <div className="empty-state">
              <div className="emoji">🕐</div>
              <h3>No history yet</h3>
              <p>Your returned books will appear here.</p>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.history.map((r) => (
                  <tr key={r._id}>
                    <td>
                      <strong>{r.book?.title}</strong>
                      <br />
                      <small style={{ color: "var(--text-light)" }}>by {r.book?.author}</small>
                    </td>
                    <td>
                      <span className={`badge ${r.status === "returned" ? "badge-success" : "badge-danger"}`}>
                        {r.status}
                      </span>
                    </td>
                    <td>{formatDate(r.returnedAt || r.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ---- TAB: RECOMMENDATIONS ---- */}
      {activeTab === "recommendations" && (
        <div>
          <p className="page-subtitle" style={{ marginBottom: 16 }}>
            Books picked for you based on your reading history
          </p>
          {recommendations.length === 0 ? (
            <div className="empty-state card">
              <div className="emoji">⭐</div>
              <h3>No recommendations yet</h3>
              <p>Browse and view some books to get personalized suggestions!</p>
            </div>
          ) : (
            <div className="books-grid">
              {recommendations.map((book) => (
                <div key={book._id} className="rec-book-card">
                  <img
                    src={book.imageUrl || "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=200&h=300&fit=crop"}
                    alt={book.title}
                    onError={(e) => {
                      e.target.src = "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=200&h=300&fit=crop";
                    }}
                  />
                  <div className="rec-info">
                    <h4>{book.title}</h4>
                    <p>by {book.author}</p>
                    <span className="book-category">{book.category}</span>
                    <br />
                    <Link to={`/books/${book._id}`} className="btn btn-outline btn-sm" style={{ marginTop: 8 }}>
                      View Book
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
