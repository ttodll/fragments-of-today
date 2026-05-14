const videoService = require("./video.service");

async function getMyTags(userId) {
  const videos = await videoService.getMyVideos(userId);
  const tagMap = new Map();

  for (const video of videos) {
    for (const tag of video.userTags || []) {
      const key = String(tag).trim();
      if (!key) continue;
      const current = tagMap.get(key) || { tag: key, count: 0, type: "USER" };
      current.count += 1;
      tagMap.set(key, current);
    }

    for (const tag of video.aiTags || []) {
      const key = String(tag).trim();
      if (!key) continue;
      const current = tagMap.get(key) || { tag: key, count: 0, type: "AI" };
      current.count += 1;
      if (current.type !== "USER") {
        current.type = "AI";
      }
      tagMap.set(key, current);
    }
  }

  return Array.from(tagMap.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.tag.localeCompare(b.tag);
  });
}

async function getVideosByTag(userId, tag) {
  const normalized = String(tag || "").trim().toLowerCase();

  if (!normalized) {
    const error = new Error("tag is required");
    error.status = 400;
    throw error;
  }

  const videos = await videoService.getMyVideos(userId);
  return videos.filter((video) => {
    const allTags = [...(video.userTags || []), ...(video.aiTags || [])].map((item) =>
      String(item).trim().toLowerCase()
    );
    return allTags.includes(normalized);
  });
}

module.exports = {
  getMyTags,
  getVideosByTag,
};
