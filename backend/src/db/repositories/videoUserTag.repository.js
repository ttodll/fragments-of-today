const db = require("../connection");

function insertUserTags(videoId, tags) {
  return new Promise((resolve, reject) => {
    if (!tags || tags.length === 0) {
      resolve([]);
      return;
    }

    const sql = `
      INSERT INTO video_user_tags (video_id, tag_name)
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

function findUserTagsByVideoId(videoId) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT tag_name
      FROM video_user_tags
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

function replaceUserTags(videoId, tags) {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(
        `DELETE FROM video_user_tags WHERE video_id = ?`,
        [videoId],
        (err) => {
          if (err) {
            reject(err);
            return;
          }

          if (!tags || tags.length === 0) {
            resolve([]);
            return;
          }

          const stmt = db.prepare(`
          INSERT INTO video_user_tags (video_id, tag_name)
          VALUES (?, ?)
        `);

          for (const tag of tags) {
            stmt.run([videoId, tag]);
          }

          stmt.finalize((finalizeErr) => {
            if (finalizeErr) {
              reject(finalizeErr);
              return;
            }
            resolve(tags);
          });
        }
      );
    });
  });
}

module.exports = {
  insertUserTags,
  findUserTagsByVideoId,
  replaceUserTags,
};
