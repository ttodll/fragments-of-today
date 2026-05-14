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

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows || []);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(row || null);
    });
  });
}

async function ensureVideoCommentTable() {
  await run(`
    CREATE TABLE IF NOT EXISTS video_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      parent_id INTEGER,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      deleted INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (parent_id) REFERENCES video_comments(id) ON DELETE CASCADE
    )
  `);

  await run(`
    CREATE INDEX IF NOT EXISTS idx_video_comments_video_id
    ON video_comments(video_id)
  `);

  await run(`
    CREATE INDEX IF NOT EXISTS idx_video_comments_parent_id
    ON video_comments(parent_id)
  `);
}

async function findCommentsByVideoId(videoId) {
  await ensureVideoCommentTable();

  return all(
    `
      SELECT
        vc.id,
        vc.video_id,
        vc.user_id,
        u.username,
        vc.parent_id,
        vc.content,
        vc.created_at,
        vc.updated_at,
        vc.deleted
      FROM video_comments vc
      LEFT JOIN users u ON u.id = vc.user_id
      WHERE vc.video_id = ?
        AND vc.deleted = 0
      ORDER BY vc.created_at ASC
    `,
    [videoId]
  );
}

async function findCommentById(commentId) {
  await ensureVideoCommentTable();

  return get(
    `
      SELECT *
      FROM video_comments
      WHERE id = ?
        AND deleted = 0
    `,
    [commentId]
  );
}

async function insertComment({ videoId, userId, parentId = null, content }) {
  await ensureVideoCommentTable();

  const createdAt = new Date().toISOString();
  const result = await run(
    `
      INSERT INTO video_comments (
        video_id,
        user_id,
        parent_id,
        content,
        created_at
      )
      VALUES (?, ?, ?, ?, ?)
    `,
    [videoId, userId, parentId, content, createdAt]
  );

  return findCommentById(result.lastID);
}

async function updateComment({ commentId, content }) {
  await ensureVideoCommentTable();

  await run(
    `
      UPDATE video_comments
      SET content = ?, updated_at = ?
      WHERE id = ?
        AND deleted = 0
    `,
    [content, new Date().toISOString(), commentId]
  );

  return findCommentById(commentId);
}

async function softDeleteComment(commentId) {
  await ensureVideoCommentTable();

  return run(
    `
      UPDATE video_comments
      SET deleted = 1, updated_at = ?
      WHERE id = ?
    `,
    [new Date().toISOString(), commentId]
  );
}

module.exports = {
  ensureVideoCommentTable,
  findCommentsByVideoId,
  findCommentById,
  insertComment,
  updateComment,
  softDeleteComment,
};
