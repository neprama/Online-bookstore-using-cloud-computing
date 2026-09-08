const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const router = express.Router();


// =====================================================
// REGISTER USER
// POST /api/auth/register
// =====================================================

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please enter all required fields"
      });
    }

    // Check password length
    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      email: email.toLowerCase()
    });

    if (existingUser) {
      return res.status(400).json({
        message: "A user with this email already exists"
      });
    }

    // Generate salt
    const salt = await bcrypt.genSalt(10);

    // Hash password
    const hashedPassword = await bcrypt.hash(
      password,
      salt
    );

    // Create new user
    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword
    });

    // Save user to MongoDB
    await user.save();

    // Create JWT payload
    const payload = {
      user: {
        id: user._id
      }
    };

    // Generate JWT
    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
      (error, token) => {
        if (error) {
          console.error(error);

          return res.status(500).json({
            message: "Could not create authentication token"
          });
        }

        res.status(201).json({
          message: "Registration successful",
          token,
          user: {
            id: user._id,
            name: user.name,
            email: user.email
          }
        });
      }
    );

  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      message: "Server error during registration"
    });
  }
});


// =====================================================
// LOGIN USER
// POST /api/auth/login
// =====================================================

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check required fields
    if (!email || !password) {
      return res.status(400).json({
        message: "Please enter email and password"
      });
    }

    // Find user
    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    // Don't reveal whether email exists
    if (!user) {
      return res.status(400).json({
        message: "Invalid email or password"
      });
    }

    // Compare password with hashed password
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid email or password"
      });
    }

    // Create JWT payload
    const payload = {
      user: {
        id: user._id
      }
    };

    // Generate JWT
    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
      (error, token) => {
        if (error) {
          console.error(error);

          return res.status(500).json({
            message: "Could not create authentication token"
          });
        }

        res.json({
          message: "Login successful",
          token,
          user: {
            id: user._id,
            name: user.name,
            email: user.email
          }
        });
      }
    );

  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Server error during login"
    });
  }
});


// =====================================================
// GET CURRENT USER
// GET /api/auth/me
// =====================================================

router.get("/me", async (req, res) => {
  try {

    // Get token from request header
    const token = req.header("x-auth-token");

    if (!token) {
      return res.status(401).json({
        message: "No authentication token provided"
      });
    }

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Get user from MongoDB
    const user = await User.findById(
      decoded.user.id
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    // Return user information
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt
    });

  } catch (error) {
    console.error("Get user error:", error);

    res.status(401).json({
      message: "Authentication token is invalid or expired"
    });
  }
});


module.exports = router;