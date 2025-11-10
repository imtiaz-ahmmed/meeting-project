// routes/dashboard.js
const express = require("express");
const router = express.Router();
const db = require("../db");
const jwt = require("jsonwebtoken");

const SECRET =
  "3a6f1c7d9e2b4f6a8d0e1c2b3f4a5d6e7b8c9f0a1d2e3f4b5c6d7e8f9a0b1c2d";

// Middleware to verify token
function verifyToken(req, res, next) {
  const token = req.headers["authorization"];
  if (!token) return res.status(401).json({ message: "No token provided" });
  jwt.verify(token, SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ message: "Invalid token" });
    req.userId = decoded.id;
    next();
  });
}

// GET /api/dashboard/:userId → meetings for the user
router.get("/:userId", verifyToken, (req, res) => {
  const userId = req.params.userId;

  const query = `
    SELECT m.*
    FROM meetings m
    JOIN meeting_participants mp ON m.id = mp.meeting_id
    WHERE mp.user_id = ? OR m.created_by = ?
    ORDER BY m.meeting_date ASC
  `;

  db.query(query, [userId, userId], (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

module.exports = router;
