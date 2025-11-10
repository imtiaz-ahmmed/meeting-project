// routes/auth.js
const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const SECRET =
  "3a6f1c7d9e2b4f6a8d0e1c2b3f4a5d6e7b8c9f0a1d2e3f4b5c6d7e8f9a0b1c2d";

// Register a user
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  const hashed = await bcrypt.hash(password, 10);

  db.query(
    "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
    [name, email, hashed],
    (err) => {
      if (err) return res.status(500).send(err);
      res.json({ message: "User registered!" });
    }
  );
});

// Login
router.post("/login", (req, res) => {
  const { email, password } = req.body;
  db.query(
    "SELECT * FROM users WHERE email=?",
    [email],
    async (err, results) => {
      if (err) return res.status(500).send(err);
      if (results.length === 0)
        return res.status(400).json({ message: "User not found" });

      const valid = await bcrypt.compare(password, results[0].password_hash);
      if (!valid) return res.status(400).json({ message: "Invalid password" });

      const token = jwt.sign(
        { id: results[0].id, role: results[0].role },
        SECRET,
        { expiresIn: "1d" }
      );
      res.json({ token, user: results[0] });
    }
  );
});

module.exports = router;
