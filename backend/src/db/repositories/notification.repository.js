const db = require("../connection");

function createNotification({
  userId,
  actorId,
  videoId = null,
  type,
  message,
  createdAt = new Date().toISOString(),
}) {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO notifications (
        user_id,
        actor_id,
        video_id,
        type,
        message,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.run(
      sql,
      [userId, actorId, videoId, type, message, createdAt],
      function (err) {
        if (err) {
          reject(err);
          return;
        }

        resolve({
          id: this.lastID,
          userId,
          actorId,
          videoId,
          type,
          message,
          readAt: null,
          createdAt,
        });
      }
    );
  });
}

function findNotificationsByUserId(userId) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT
        n.id,
        n.user_id,
        n.actor_id,
        n.video_id,
        n.type,
        n.message,
        n.read_at,
        n.created_at,
        u.username AS actor_username
      FROM notifications n
      JOIN users u ON u.id = n.actor_id
      WHERE n.user_id = ?
      ORDER BY n.created_at DESC
      LIMIT 100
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

function countUnreadNotifications(userId) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT COUNT(*) AS count
      FROM notifications
      WHERE user_id = ?
        AND read_at IS NULL
    `;

    db.get(sql, [userId], (err, row) => {
      if (err) {
        reject(err);
        return;
      }

      resolve(row?.count ?? 0);
    });
  });
}

function markNotificationAsRead({ id, userId }) {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE notifications
      SET read_at = ?
      WHERE id = ?
        AND user_id = ?
    `;

    const readAt = new Date().toISOString();

    db.run(sql, [readAt, id, userId], function (err) {
      if (err) {
        reject(err);
        return;
      }

      resolve({ updated: this.changes, readAt });
    });
  });
}

function markAllNotificationsAsRead(userId) {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE notifications
      SET read_at = ?
      WHERE user_id = ?
        AND read_at IS NULL
    `;

    const readAt = new Date().toISOString();

    db.run(sql, [readAt, userId], function (err) {
      if (err) {
        reject(err);
        return;
      }

      resolve({ updated: this.changes, readAt });
    });
  });
}

module.exports = {
  createNotification,
  findNotificationsByUserId,
  countUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
};
