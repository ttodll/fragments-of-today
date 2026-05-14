const db = require("../connection");

function insertAiTags(videoId, tags) {
  return new Promise((resolve, reject) => {
    if (!tags || tags.length === 0) {
      resolve([]);
      return;
    }

    const sql = `
      INSERT INTO video_ai_tags (video_id, tag_name)
      VALUES (?, ?)
    `;

    const stmt = db.prepare(sql);
    for (const tag of tags) {
      stmt.run([videoId, tag]);
    }

    stmt.finalize((err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(tags);
    });
  });
}

function findAiTagsByVideoId(videoId) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT tag_name
      FROM video_ai_tags
      WHERE video_id = ?
      ORDER BY id ASC
    `;

    db.all(sql, [videoId], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve((rows || []).map((row) => row.tag_name));
    });
  });
}

function deleteAiTagsByVideoId(videoId) {
  return new Promise((resolve, reject) => {
    db.run(
      `DELETE FROM video_ai_tags WHERE video_id = ?`,
      [videoId],
      function (err) {
        if (err) {
          reject(err);
          return;
        }
        resolve({ deleted: this.changes });
      }
    );
  });
}

module.exports = {
  insertAiTags,
  findAiTagsByVideoId,
  deleteAiTagsByVideoId,
};
