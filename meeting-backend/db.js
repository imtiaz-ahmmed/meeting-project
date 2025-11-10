// db.js
const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost", // XAMPP MySQL host
  user: "root", // XAMPP default user
  password: "", // XAMPP default password
  database: "meeting_scheduler", // your database name
});

db.connect((err) => {
  if (err) throw err;
  console.log("Connected to MySQL database");
});

module.exports = db;
