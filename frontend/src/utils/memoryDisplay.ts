import type { VideoDetail, VideoListItem } from "../types/video";

type MemoryLike = VideoListItem | VideoDetail;

function cleanTag(tag?: string | null) {
  if (!tag) return "";
  return String(tag).replace(/^#/, "").trim();
}

export function getMemoryTitle(video: MemoryLike) {
  const aiTag = Array.isArray(video.aiTags) ? cleanTag(video.aiTags[0]) : "";
  const userTag = Array.isArray(video.userTags)
    ? cleanTag(video.userTags[0])
    : "";

  const keyword = aiTag || userTag || "memory";

  return `#${video.id} ${keyword}`;
}
