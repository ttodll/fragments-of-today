const fs = require("fs");
const path = require("path");
const db = require("./connection");

const schemaPath = path.join(__dirname, "./schema.sql");

function runSql(sql) {
  return new Promise((resolve, reject) => {
    db.exec(sql, (err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });
}

function getTableColumns(tableName) {
  return new Promise((resolve, reject) => {
    db.all(`PRAGMA table_info(${tableName})`, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows || []);
    });
  });
}

async function addColumnIfMissing(tableName, columnName, ddl) {
  const columns = await getTableColumns(tableName);
  const exists = columns.some((col) => col.name === columnName);

  if (!exists) {
    await runSql(`ALTER TABLE ${tableName} ADD COLUMN ${ddl};`);
    console.log(`[DB] Added ${tableName}.${columnName} column`);
  }
}

function runMigrations() {
  return new Promise(async (resolve, reject) => {
    try {
      const schema = fs.readFileSync(schemaPath, "utf-8");

      await runSql(schema);

      await addColumnIfMissing(
        "videos",
        "type",
        "type TEXT NOT NULL DEFAULT 'VIDEO' CHECK (type IN ('VIDEO', 'IMAGE'))"
      );

      await addColumnIfMissing(
        "videos",
        "thumbnail_file_name",
        "thumbnail_file_name TEXT NOT NULL DEFAULT ''"
      );

      await runSql(`
        CREATE TABLE IF NOT EXISTS video_likes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          video_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(video_id, user_id)
        );
      `);

      await runSql(`
        UPDATE videos
        SET type = 'IMAGE'
        WHERE LOWER(file_name) LIKE '%.jpg'
           OR LOWER(file_name) LIKE '%.jpeg'
           OR LOWER(file_name) LIKE '%.png'
           OR LOWER(file_name) LIKE '%.webp'
           OR LOWER(file_name) LIKE '%.gif'
           OR LOWER(file_name) LIKE '%.heic'
           OR LOWER(file_name) LIKE '%.heif';
      `);

      await runSql(`
        UPDATE videos
        SET type = 'VIDEO'
        WHERE type IS NULL
           OR TRIM(type) = '';
      `);

      await runSql(`
        UPDATE videos
        SET thumbnail_file_name = file_name
        WHERE type = 'IMAGE'
          AND (thumbnail_file_name IS NULL OR TRIM(thumbnail_file_name) = '');
      `);

      console.log("[DB] Migration completed");
      resolve();
    } catch (err) {
      console.error("[DB] Migration failed:", err.message);
      reject(err);
    }
  });
}

module.exports = {
  runMigrations,
};
