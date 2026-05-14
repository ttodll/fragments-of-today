const db = require("../connection");

function createRefreshToken({ userId, tokenHash, expiresAt, createdAt }) {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO refresh_tokens (user_id, token_hash, expires_at, revoked, created_at)
      VALUES (?, ?, ?, 0, ?)
    `;

    db.run(sql, [userId, tokenHash, expiresAt, createdAt], function (err) {
      if (err) {
        reject(err);
        return;
      }

      resolve({
        id: this.lastID,
        userId,
        tokenHash,
        expiresAt,
        revoked: 0,
        createdAt,
      });
    });
  });
}

function findRefreshTokenByHash(tokenHash) {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT * FROM refresh_tokens WHERE token_hash = ?`,
      [tokenHash],
      (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(row || null);
      }
    );
  });
}

function revokeRefreshTokenByHash(tokenHash) {
  return new Promise((resolve, reject) => {
    db.run(
      `UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?`,
      [tokenHash],
      function (err) {
        if (err) {
          reject(err);
          return;
        }
        resolve({ updated: this.changes });
      }
    );
  });
}

module.exports = {
  createRefreshToken,
  findRefreshTokenByHash,
  revokeRefreshTokenByHash,
};
