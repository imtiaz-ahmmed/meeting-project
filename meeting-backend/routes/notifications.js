// // routes/notifications.js
const express = require("express");
const router = express.Router();
const db = require("../db");

// Get today’s meetings for a user
router.get("/:userId", (req, res) => {
  const { userId } = req.params;
  const sql = `
    SELECT m.*
    FROM meetings m
    JOIN meeting_participants mp ON m.id = mp.meeting_id
    WHERE mp.user_id = ? AND DATE(m.meeting_date) = CURDATE()
  `;
  db.query(sql, [userId], (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

module.exports = router;
