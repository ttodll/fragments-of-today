const videoService = require("./video.service");

function normalizeSearchText(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function buildSearchTokens(query) {
  const normalized = normalizeSearchText(query);

  if (!normalized) {
    return [];
  }

  return normalized
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

function buildVideoSearchCorpus(video) {
  return [
    String(video.id ?? ""),
    video.summary ?? "",
    video.transcript ?? "",
    video.emotion ?? "",
    video.visibility ?? "",
    ...(video.aiTags ?? []),
    ...(video.userTags ?? []),
  ]
    .join(" ")
    .toLowerCase();
}

function matchesAllTokens(video, tokens) {
  if (!tokens.length) {
    return true;
  }

  const corpus = buildVideoSearchCorpus(video);
  return tokens.every((token) => corpus.includes(token));
}

function matchesDate(video, date) {
  if (!date) {
    return true;
  }

  return String(video.createdAt || "").startsWith(date);
}

function matchesEmotion(video, emotion) {
  const normalizedEmotion = normalizeSearchText(emotion);

  if (!normalizedEmotion) {
    return true;
  }

  return normalizeSearchText(video.emotion) === normalizedEmotion;
}

async function searchMyVideos({ userId, q = "", date = "", emotion = "" }) {
  let videos = await videoService.getMyVideos(userId);

  videos = videos.filter((video) => video.status === "DONE");

  const tokens = buildSearchTokens(q);

  return videos.filter((video) => {
    return (
      matchesDate(video, date) &&
      matchesEmotion(video, emotion) &&
      matchesAllTokens(video, tokens)
    );
  });
}

module.exports = {
  searchMyVideos,
};
