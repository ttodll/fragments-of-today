const fs = require("fs");
const path = require("path");

const dbPath = path.join(__dirname, "../db/videos.json");

function ensureDbFile() {
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify({ videos: [] }, null, 2), "utf-8");
    return;
  }

  try {
    const raw = fs.readFileSync(dbPath, "utf-8");
    const data = JSON.parse(raw);

    if (!data || !Array.isArray(data.videos)) {
      fs.writeFileSync(
        dbPath,
        JSON.stringify({ videos: [] }, null, 2),
        "utf-8"
      );
    }
  } catch (error) {
    fs.writeFileSync(dbPath, JSON.stringify({ videos: [] }, null, 2), "utf-8");
  }
}

function readDb() {
  ensureDbFile();
  const raw = fs.readFileSync(dbPath, "utf-8");
  return JSON.parse(raw);
}

function writeDb(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), "utf-8");
}

function normalizeVideo(video) {
  return {
    id: video.id || "",
    file: video.file || "",
    createdAt: video.createdAt || "",

    audioFile: video.audioFile || "",
    transcript: video.transcript || "",
    summary: video.summary || "",
    keywords: Array.isArray(video.keywords) ? video.keywords : [],
    emotion: video.emotion || "",
    segments: Array.isArray(video.segments) ? video.segments : [],
    subtitleFile: video.subtitleFile || "",

    status: video.status || "UPLOADED",
    error: video.error || "",

    type: video.type || "VIDEO",
  };
}

function getVideos() {
  const db = readDb();
  return db.videos.map(normalizeVideo);
}

function getVideoById(id) {
  const videos = getVideos();
  return videos.find((video) => video.id === id) || null;
}

function saveVideo(video) {
  const db = readDb();
  const normalizedVideo = normalizeVideo(video);

  db.videos.push(normalizedVideo);
  writeDb(db);

  return normalizedVideo;
}

function updateVideo(id, updates) {
  const db = readDb();
  const index = db.videos.findIndex((video) => video.id === id);

  if (index === -1) {
    return null;
  }

  const updatedVideo = normalizeVideo({
    ...db.videos[index],
    ...updates,
    id: db.videos[index].id,
  });

  db.videos[index] = updatedVideo;
  writeDb(db);

  return updatedVideo;
}

module.exports = {
  getVideos,
  getVideoById,
  saveVideo,
  updateVideo,
};
