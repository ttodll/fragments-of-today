const db = require("../connection");

function createFriendship({ user1Id, user2Id, createdAt }) {
  const a = Math.min(user1Id, user2Id);
  const b = Math.max(user1Id, user2Id);

  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO friendships (user1_id, user2_id, created_at)
      VALUES (?, ?, ?)
    `;

    db.run(sql, [a, b, createdAt], function (err) {
      if (err) {
        reject(err);
        return;
      }

      resolve({
        id: this.lastID,
        user1Id: a,
        user2Id: b,
        createdAt,
      });
    });
  });
}

function findFriendship(user1Id, user2Id) {
  const a = Math.min(user1Id, user2Id);
  const b = Math.max(user1Id, user2Id);

  return new Promise((resolve, reject) => {
    const sql = `
      SELECT *
      FROM friendships
      WHERE user1_id = ? AND user2_id = ?
    `;

    db.get(sql, [a, b], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row || null);
    });
  });
}

function findFriendsByUserId(userId) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT
        u.id,
        u.username,
        u.email,
        f.created_at AS friended_at
      FROM friendships f
      JOIN users u
        ON u.id = CASE
          WHEN f.user1_id = ? THEN f.user2_id
          ELSE f.user1_id
        END
      WHERE f.user1_id = ? OR f.user2_id = ?
      ORDER BY f.created_at DESC
    `;

    db.all(sql, [userId, userId, userId], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows || []);
    });
  });
}

function findFriendIdsByUserId(userId) {
  return new Promise((resolve, reject) => {
    const sql = `
        SELECT
          CASE
            WHEN user1_id = ? THEN user2_id
            ELSE user1_id
          END AS friend_id
        FROM friendships
        WHERE user1_id = ? OR user2_id = ?
      `;

    db.all(sql, [userId, userId, userId], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve((rows || []).map((row) => row.friend_id));
    });
  });
}

function deleteFriendship(user1Id, user2Id) {
  const a = Math.min(user1Id, user2Id);
  const b = Math.max(user1Id, user2Id);

  return new Promise((resolve, reject) => {
    const sql = `
      DELETE FROM friendships
      WHERE user1_id = ? AND user2_id = ?
    `;

    db.run(sql, [a, b], function (err) {
      if (err) {
        reject(err);
        return;
      }
      resolve({ deleted: this.changes });
    });
  });
}

module.exports = {
  createFriendship,
  findFriendship,
  findFriendsByUserId,
  findFriendIdsByUserId,
  deleteFriendship,
};
