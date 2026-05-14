const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const dbPath = path.join(__dirname, "../../../data/app.db");

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("[DB] Failed to connect:", err.message);
    return;
  }
  console.log("[DB] Connected to SQLite:", dbPath);
});

module.exports = db;
