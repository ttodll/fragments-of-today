const db = require("../connection");

function insertSegments(videoId, segments) {
  return new Promise((resolve, reject) => {
    if (!segments || segments.length === 0) {
      resolve([]);
      return;
    }

    const sql = `
      INSERT INTO video_segments (video_id, start_sec, end_sec, text, emotion)
      VALUES (?, ?, ?, ?, ?)
    `;

    const stmt = db.prepare(sql);

    for (const segment of segments) {
      stmt.run([
        videoId,
        segment.startSec,
        segment.endSec,
        segment.text || "",
        segment.emotion || "",
      ]);
    }

    stmt.finalize((err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(segments);
    });
  });
}

function findSegmentsByVideoId(videoId) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT start_sec, end_sec, text, emotion
      FROM video_segments
      WHERE video_id = ?
      ORDER BY start_sec ASC
    `;

    db.all(sql, [videoId], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }

      resolve(
        (rows || []).map((row) => ({
          startSec: row.start_sec,
          endSec: row.end_sec,
          text: row.text,
          emotion: row.emotion,
        }))
      );
    });
  });
}

function deleteSegmentsByVideoId(videoId) {
  return new Promise((resolve, reject) => {
    db.run(
      `DELETE FROM video_segments WHERE video_id = ?`,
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
  insertSegments,
  findSegmentsByVideoId,
  deleteSegmentsByVideoId,
};
