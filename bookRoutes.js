// ==========================================
// models/User.js - User database schema
// ==========================================

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs"); // For hashing passwords

// Define what a User looks like in the database
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"], // Validation
      trim: true, // Removes extra spaces
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true, // No two users can have the same email
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 6,
    },
    // Role controls what the user can do
    role: {
      type: String,
      enum: ["student", "admin"], // Only these two values allowed
      default: "student",
    },
    // Track books the user is currently borrowing
    borrowedBooks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Book", // References the Book model
      },
    ],
    // Track what categories/books user has viewed (for recommendations)
    viewHistory: [
      {
        type: String, // We'll store category names here
      },
    ],
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
  }
);

// ---- HASH PASSWORD BEFORE SAVING ----
// This runs automatically before every save() call
userSchema.pre("save", async function (next) {
  // Only hash if password was changed (not on every update)
  if (!this.isModified("password")) return next();

  // bcrypt.hash(password, saltRounds) - higher salt = more secure but slower
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// ---- METHOD TO CHECK PASSWORD ----
// Used during login to compare entered password with stored hash
userSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
