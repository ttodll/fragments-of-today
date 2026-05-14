const videoService = require("./video.service");
const {
  isValidDateInput,
  isValidMonthInput,
  toDateKey,
  toMonthKey,
} = require("../utils/time");

function normalizeEmotion(emotion) {
  return String(emotion || "").trim().toLowerCase() || "neutral";
}

async function getCalendarSummary(userId, month) {
  if (month && !isValidMonthInput(month)) {
    const error = new Error("month must be in YYYY-MM format");
    error.status = 400;
    throw error;
  }

  const videos = await videoService.getMyVideos(userId);
  const filtered = month
    ? videos.filter((video) => toMonthKey(video.createdAt) === month)
    : videos;

  const byDate = new Map();

  for (const video of filtered) {
    const key = toDateKey(video.createdAt);
    if (!key) continue;

    const current = byDate.get(key) || {
      date: key,
      count: 0,
      emotion: "neutral",
    };

    current.count += 1;
    if (current.emotion === "neutral" && video.emotion) {
      current.emotion = normalizeEmotion(video.emotion);
    }

    byDate.set(key, current);
  }

  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

async function getVideosByDate(userId, date) {
  if (!isValidDateInput(date)) {
    const error = new Error("date must be in YYYY-MM-DD format");
    error.status = 400;
    throw error;
  }

  const videos = await videoService.getMyVideos(userId);
  return videos.filter((video) => toDateKey(video.createdAt) === date);
}

module.exports = {
  getCalendarSummary,
  getVideosByDate,
};
