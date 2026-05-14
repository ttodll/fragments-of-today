const db = require("../connection");

function createUser({ email, username, passwordHash, createdAt }) {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO users (email, username, password_hash, created_at)
      VALUES (?, ?, ?, ?)
    `;

    db.run(sql, [email, username, passwordHash, createdAt], function (err) {
      if (err) {
        reject(err);
        return;
      }

      resolve({
        id: this.lastID,
        email,
        username,
        passwordHash,
        createdAt,
      });
    });
  });
}

function findUserByEmail(email) {
  return new Promise((resolve, reject) => {
    db.get(`SELECT * FROM users WHERE email = ?`, [email], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row || null);
    });
  });
}

function findUserById(id) {
  return new Promise((resolve, reject) => {
    db.get(`SELECT * FROM users WHERE id = ?`, [id], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row || null);
    });
  });
}

function findUserByUsername(username) {
  return new Promise((resolve, reject) => {
    db.get(`SELECT * FROM users WHERE username = ?`, [username], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row || null);
    });
  });
}

function findUserByUsernameOrEmail(identifier) {
  const value = String(identifier || "")
    .trim()
    .toLowerCase();

  return new Promise((resolve, reject) => {
    const sql = `
      SELECT *
      FROM users
      WHERE LOWER(username) = ? OR LOWER(email) = ?
      LIMIT 1
    `;

    db.get(sql, [value, value], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row || null);
    });
  });
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserByUsername,
  findUserByUsernameOrEmail,
  findUserById,
};
