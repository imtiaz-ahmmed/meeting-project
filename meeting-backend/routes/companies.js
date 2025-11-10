// routes/companies.js
const express = require("express");
const router = express.Router();
const db = require("../db");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config");

// Accept raw token or "Bearer <token>"
function verifyToken(req, res, next) {
  let token = req.headers["authorization"];
  if (!token) return res.status(401).json({ message: "No token provided" });
  if (token.startsWith("Bearer ")) token = token.slice(7);
  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ message: "Invalid token" });
    req.userId = decoded.id;
    next();
  });
}

// GET /api/companies - list all companies with contacts
router.get("/", verifyToken, (req, res) => {
  db.query("SELECT * FROM companies ORDER BY id DESC", (err, companies) => {
    if (err) return res.status(500).send(err);
    if (!companies.length) return res.json([]);

    const ids = companies.map((c) => c.id);
    db.query(
      "SELECT * FROM company_contacts WHERE company_id IN (?) ORDER BY id ASC",
      [ids],
      (err2, contacts) => {
        if (err2) return res.status(500).send(err2);
        // attach contacts to companies
        const grouped = {};
        contacts.forEach((ct) => {
          if (!grouped[ct.company_id]) grouped[ct.company_id] = [];
          grouped[ct.company_id].push(ct);
        });
        const out = companies.map((c) => ({
          ...c,
          contacts: grouped[c.id] || [],
        }));
        res.json(out);
      }
    );
  });
});

// GET /api/companies/:id - get one company with contacts
router.get("/:id", verifyToken, (req, res) => {
  const id = req.params.id;
  db.query("SELECT * FROM companies WHERE id=?", [id], (err, rows) => {
    if (err) return res.status(500).send(err);
    if (!rows.length)
      return res.status(404).json({ message: "Company not found" });
    const company = rows[0];
    db.query(
      "SELECT * FROM company_contacts WHERE company_id=? ORDER BY id ASC",
      [id],
      (err2, contacts) => {
        if (err2) return res.status(500).send(err2);
        company.contacts = contacts;
        res.json(company);
      }
    );
  });
});

// POST /api/companies - add new company with contacts
router.post("/", verifyToken, (req, res) => {
  const { name, address, contacts } = req.body;
  if (!name) return res.status(400).json({ message: "Company name required" });

  db.query(
    "INSERT INTO companies (name, address) VALUES (?, ?)",
    [name, address || ""],
    (err, result) => {
      if (err) return res.status(500).send(err);
      const companyId = result.insertId;

      if (contacts && Array.isArray(contacts) && contacts.length) {
        const values = contacts.map((c) => [
          companyId,
          c.name || "",
          c.designation || "",
          c.phone || "",
          c.email || "",
        ]);
        db.query(
          "INSERT INTO company_contacts (company_id, name, designation, phone, email) VALUES ?",
          [values],
          (err2) => {
            if (err2) return res.status(500).send(err2);
            return res.json({
              message: "Company added with contacts",
              id: companyId,
            });
          }
        );
      } else {
        return res.json({ message: "Company added", id: companyId });
      }
    }
  );
});

// PUT /api/companies/:id - update company and replace contacts
router.put("/:id", verifyToken, (req, res) => {
  const id = req.params.id;
  const { name, address, contacts } = req.body;

  db.query(
    "UPDATE companies SET name=?, address=? WHERE id=?",
    [name, address || "", id],
    (err) => {
      if (err) return res.status(500).send(err);

      // remove old contacts then insert new ones
      db.query(
        "DELETE FROM company_contacts WHERE company_id=?",
        [id],
        (err2) => {
          if (err2) return res.status(500).send(err2);
          if (contacts && Array.isArray(contacts) && contacts.length) {
            const values = contacts.map((c) => [
              id,
              c.name || "",
              c.designation || "",
              c.phone || "",
              c.email || "",
            ]);
            db.query(
              "INSERT INTO company_contacts (company_id, name, designation, phone, email) VALUES ?",
              [values],
              (err3) => {
                if (err3) return res.status(500).send(err3);
                return res.json({ message: "Company and contacts updated" });
              }
            );
          } else {
            return res.json({ message: "Company updated (no contacts)" });
          }
        }
      );
    }
  );
});

module.exports = router;
