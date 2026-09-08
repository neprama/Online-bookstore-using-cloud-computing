const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const router = express.Router();


// ===============================
// REGISTER
// ===============================

router.post("/register", async (req, res) => {
  try {
    const {
      name,
      email,
      password
    } = req.body;

    // Check required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please enter all required fields"
      });
    }

    // Check existing user
    const existingUser = await User.findOne({
      email
    });

    if (existingUser) {
      return res.status(400).json({
        message: "User already exists"
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);

    const hashedPassword =
      await bcrypt.hash(password, salt);

    // Create user
    const user = new User({
      name,
      email,
      password: hashedPassword
    });

    await user.save();

    // Create JWT
    const payload = {
      user: {
        id: user.id
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
      (error, token) => {

        if (error) {
          return res.status(500).json({
            message: "Token generation failed"
          });
        }

        res.json({
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email
          }
        });
      }
    );

  } catch (error) {

    console.error(error);

    res.status(500).json({
      message: "Server error"
    });

  }
});


// ===============================
// LOGIN
// ===============================

router.post("/login", async (req, res) => {

  try {

    const {
      email,
      password
    } = req.body;

    // Check fields

    if (!email || !password) {

      return res.status(400).json({
        message: "Please enter email and password"
      });

    }

    // Find user

    const user = await User.findOne({
      email
    });

    if (!user) {

      return res.status(400).json({
        message: "Invalid email or password"
      });

    }

    // Compare passwords

    const isMatch =
      await bcrypt.compare(
        password,
        user.password
      );

    if (!isMatch) {

      return res.status(400).json({
        message: "Invalid email or password"
      });

    }

    // Create token

    const payload = {
      user: {
        id: user.id
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
      (error, token) => {

        if (error) {

          return res.status(500).json({
            message: "Token generation failed"
          });

        }

        res.json({
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email
          }
        });

      }
    );

  } catch (error) {

    console.error(error);

    res.status(500).json({
      message: "Server error"
    });

  }

});


// ===============================
// GET CURRENT USER
// ===============================

router.get("/me", async (req, res) => {

  try {

    const token =
      req.header("x-auth-token");

    if (!token) {

      return res.status(401).json({
        message: "No token, authorization denied"
      });

    }

    const decoded =
      jwt.verify(
        token,
        process.env.JWT_SECRET
      );

    const user =
      await User.findById(
        decoded.user.id
      ).select("-password");

    res.json(user);

  } catch (error) {

    console.error(error);

    res.status(401).json({
      message: "Token is not valid"
    });

  }

});


module.exports = router;