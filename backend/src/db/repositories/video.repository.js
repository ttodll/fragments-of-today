const db = require("../connection");

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) {
        reject(err);
        return;
      }
      resolve({ changes: this.changes, lastID: this.lastID });
    });
  });
}

async function ensureVideoLikesTable() {
  await run(`
    CREATE TABLE IF NOT EXISTS video_likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(video_id, user_id)
    )
  `);

  await run(`
    CREATE INDEX IF NOT EXISTS idx_video_likes_video_id
    ON video_likes(video_id)
  `);

  await run(`
    CREATE INDEX IF NOT EXISTS idx_video_likes_user_id
    ON video_likes(user_id)
  `);
}

function createVideo({
  userId,
  fileName,
  thumbnailFileName = "",
  audioFileName = null,
  subtitleFileName = null,
  createdAt,
  visibility = "PRIVATE",
  transcript = "",
  summary = "",
  emotion = "",
  status = "UPLOADED",
  errorMessage = "",
  type = "VIDEO",
}) {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO videos (
        user_id,
        file_name,
        thumbnail_file_name,
        audio_file_name,
        subtitle_file_name,
        created_at,
        visibility,
        transcript,
        summary,
        emotion,
        status,
        error_message,
        type
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(
      sql,
      [
        userId,
        fileName,
        thumbnailFileName,
        audioFileName,
        subtitleFileName,
        createdAt,
        visibility,
        transcript,
        summary,
        emotion,
        status,
        errorMessage,
        type,
      ],
      function (err) {
        if (err) {
          reject(err);
          return;
        }

        resolve({
          id: this.lastID,
          userId,
          fileName,
          thumbnailFileName,
          audioFileName,
          subtitleFileName,
          createdAt,
          visibility,
          transcript,
          summary,
          emotion,
          status,
          errorMessage,
          type,
        });
      }
    );
  });
}

function findVideoById(id) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT v.*, u.username AS username
      FROM videos v
      LEFT JOIN users u ON u.id = v.user_id
      WHERE v.id = ?
    `;

    db.get(sql, [id], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row || null);
    });
  });
}

function findVideosByUserId(userId) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT v.*, u.username AS username
      FROM videos v
      LEFT JOIN users u ON u.id = v.user_id
      WHERE v.user_id = ?
      ORDER BY v.created_at DESC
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

function findFeedVideosByUserIds(userIds) {
  return new Promise((resolve, reject) => {
    if (!userIds || userIds.length === 0) {
      resolve([]);
      return;
    }

    const placeholders = userIds.map(() => "?").join(", ");
    const sql = `
      SELECT v.*, u.username AS username
      FROM videos v
      LEFT JOIN users u ON u.id = v.user_id
      WHERE v.user_id IN (${placeholders})
        AND v.visibility IN ('PUBLIC', 'FRIENDS')
        AND v.status = 'DONE'
      ORDER BY v.created_at DESC
    `;

    db.all(sql, userIds, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows || []);
    });
  });
}

function findPublicVideos() {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT v.*, u.username AS username
      FROM videos v
      LEFT JOIN users u ON u.id = v.user_id
      WHERE v.visibility = 'PUBLIC'
        AND v.status = 'DONE'
      ORDER BY v.created_at DESC
    `;

    db.all(sql, [], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }

      resolve(rows || []);
    });
  });
}

function updateVideoProcessingFields({
  id,
  thumbnailFileName,
  audioFileName,
  subtitleFileName,
  transcript,
  summary,
  emotion,
  status,
  errorMessage,
}) {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE videos
      SET
        thumbnail_file_name = ?,
        audio_file_name = ?,
        subtitle_file_name = ?,
        transcript = ?,
        summary = ?,
        emotion = ?,
        status = ?,
        error_message = ?
      WHERE id = ?
    `;

    db.run(
      sql,
      [
        thumbnailFileName || "",
        audioFileName || "",
        subtitleFileName || "",
        transcript || "",
        summary || "",
        emotion || "neutral",
        status,
        errorMessage || "",
        id,
      ],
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

function updateVideoStatus({ id, status, errorMessage = "" }) {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE videos
      SET status = ?, error_message = ?
      WHERE id = ?
    `;

    db.run(sql, [status, errorMessage, id], function (err) {
      if (err) {
        reject(err);
        return;
      }

      resolve({ updated: this.changes });
    });
  });
}

function updateVideoVisibility({ id, visibility }) {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE videos
      SET visibility = ?
      WHERE id = ?
    `;

    db.run(sql, [visibility, id], function (err) {
      if (err) {
        reject(err);
        return;
      }

      resolve({ updated: this.changes });
    });
  });
}

function addLike(videoId, userId) {
  return ensureVideoLikesTable().then(
    () =>
      new Promise((resolve, reject) => {
        const sql = `
      INSERT OR IGNORE INTO video_likes (video_id, user_id)
      VALUES (?, ?)
    `;

        db.run(sql, [videoId, userId], function (err) {
          if (err) {
            reject(err);
            return;
          }

          resolve({ inserted: this.changes });
        });
      })
  );
}

function removeLike(videoId, userId) {
  return ensureVideoLikesTable().then(
    () =>
      new Promise((resolve, reject) => {
        const sql = `
      DELETE FROM video_likes
      WHERE video_id = ? AND user_id = ?
    `;

        db.run(sql, [videoId, userId], function (err) {
          if (err) {
            reject(err);
            return;
          }

          resolve({ deleted: this.changes });
        });
      })
  );
}

function countLikes(videoId) {
  return ensureVideoLikesTable().then(
    () =>
      new Promise((resolve, reject) => {
        const sql = `
      SELECT COUNT(*) AS count
      FROM video_likes
      WHERE video_id = ?
    `;

        db.get(sql, [videoId], (err, row) => {
          if (err) {
            reject(err);
            return;
          }

          resolve(row?.count ?? 0);
        });
      })
  );
}

function isLiked(videoId, userId) {
  return ensureVideoLikesTable().then(
    () =>
      new Promise((resolve, reject) => {
        const sql = `
      SELECT id
      FROM video_likes
      WHERE video_id = ? AND user_id = ?
      LIMIT 1
    `;

        db.get(sql, [videoId, userId], (err, row) => {
          if (err) {
            reject(err);
            return;
          }

          resolve(Boolean(row));
        });
      })
  );
}

function deleteVideoById(id) {
  return new Promise((resolve, reject) => {
    const sql = `
      DELETE FROM videos
      WHERE id = ?
    `;

    db.run(sql, [id], function (err) {
      if (err) {
        reject(err);
        return;
      }

      resolve({ deleted: this.changes });
    });
  });
}

module.exports = {
  createVideo,
  findVideoById,
  findVideosByUserId,
  findFeedVideosByUserIds,
  findPublicVideos,
  updateVideoProcessingFields,
  updateVideoStatus,
  updateVideoVisibility,
  addLike,
  removeLike,
  countLikes,
  isLiked,
  deleteVideoById,
};
