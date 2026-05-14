const db = require("../connection");

function createFriendRequest({ senderId, receiverId, status, createdAt }) {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO friend_requests (sender_id, receiver_id, status, created_at)
      VALUES (?, ?, ?, ?)
    `;

    db.run(sql, [senderId, receiverId, status, createdAt], function (err) {
      if (err) {
        reject(err);
        return;
      }

      resolve({
        id: this.lastID,
        senderId,
        receiverId,
        status,
        createdAt,
      });
    });
  });
}

function findPendingRequest(senderId, receiverId) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT *
      FROM friend_requests
      WHERE sender_id = ?
        AND receiver_id = ?
        AND status = 'PENDING'
    `;

    db.get(sql, [senderId, receiverId], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row || null);
    });
  });
}

function findRequestById(id) {
  return new Promise((resolve, reject) => {
    db.get(`SELECT * FROM friend_requests WHERE id = ?`, [id], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row || null);
    });
  });
}

function updateRequestStatus({ id, status, respondedAt }) {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE friend_requests
      SET status = ?, responded_at = ?
      WHERE id = ?
    `;

    db.run(sql, [status, respondedAt, id], function (err) {
      if (err) {
        reject(err);
        return;
      }
      resolve({ updated: this.changes });
    });
  });
}

function findReceivedRequestsByUserId(userId) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT
        fr.id,
        fr.sender_id,
        fr.receiver_id,
        fr.status,
        fr.created_at,
        fr.responded_at,
        u.username AS sender_username,
        u.email AS sender_email
      FROM friend_requests fr
      JOIN users u ON u.id = fr.sender_id
      WHERE fr.receiver_id = ?
        AND fr.status = 'PENDING'
      ORDER BY fr.created_at DESC
    `;

    db.all(sql, [userId], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows || []);
    });
  });
}

module.exports = {
  createFriendRequest,
  findPendingRequest,
  findRequestById,
  updateRequestStatus,
  findReceivedRequestsByUserId,
};
