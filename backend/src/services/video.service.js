const {
  findVideoById,
  findVideosByUserId,
  findFeedVideosByUserIds,
  findPublicVideos,
  updateVideoVisibility,
  addLike,
  removeLike,
  countLikes,
  isLiked,
  deleteVideoById,
} = require("../db/repositories/video.repository");

const {
  findAiTagsByVideoId,
} = require("../db/repositories/videoAiTag.repository");

const {
  findUserTagsByVideoId,
  replaceUserTags,
} = require("../db/repositories/videoUserTag.repository");

const {
  findSegmentsByVideoId,
} = require("../db/repositories/videoSegment.repository");

const {
  findFriendIdsByUserId,
} = require("../db/repositories/friendship.repository");

const {
  findCommentsByVideoId,
  findCommentById,
  insertComment,
  updateComment,
  softDeleteComment,
} = require("../db/repositories/videoComment.repository");

const { canViewVideo, assertOwner } = require("./permission.service");

const {
  createLikeNotification,
  createCommentNotification,
  createReplyNotification,
} = require("./notification.service");

function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  return tags.map((tag) => String(tag).trim()).filter((tag) => tag.length > 0);
}

function validateVisibility(visibility) {
  const allowed = ["PRIVATE", "FRIENDS", "PUBLIC"];
  if (!allowed.includes(visibility)) {
    const error = new Error("Invalid visibility");
    error.status = 400;
    throw error;
  }
}

async function enrichVideo(video) {
  const [aiTags, userTags, segments, likeCount] = await Promise.all([
    findAiTagsByVideoId(video.id),
    findUserTagsByVideoId(video.id),
    findSegmentsByVideoId(video.id),
    countLikes(video.id),
  ]);

  return {
    id: video.id,
    userId: video.user_id,
    username: video.username ?? null,
    ownerUsername: video.username ?? null,
    fileName: video.file_name,
    thumbnailFileName:
      video.thumbnail_file_name ||
      (video.type === "IMAGE" ? video.file_name : ""),
    audioFileName: video.audio_file_name,
    subtitleFileName: video.subtitle_file_name,
    createdAt: video.created_at,
    visibility: video.visibility,
    transcript: video.transcript,
    summary: video.summary,
    emotion: video.emotion,
    status: video.status,
    errorMessage: video.error_message,
    aiTags,
    userTags,
    segments,
    type: video.type || "VIDEO",
    likeCount,
  };
}

async function getMyVideos(userId) {
  const videos = await findVideosByUserId(userId);
  return Promise.all(videos.map(enrichVideo));
}

async function getVideoDetail(videoId, viewerId) {
  const video = await findVideoById(videoId);

  if (!video) {
    const error = new Error("Video not found");
    error.status = 404;
    throw error;
  }

  const allowed = await canViewVideo(video, viewerId);
  if (!allowed) {
    const error = new Error("Forbidden");
    error.status = 403;
    throw error;
  }

  return enrichVideo(video);
}

async function patchVisibility(videoId, currentUserId, visibility) {
  validateVisibility(visibility);

  const video = await findVideoById(videoId);
  if (!video) {
    const error = new Error("Video not found");
    error.status = 404;
    throw error;
  }

  assertOwner(video, currentUserId);

  await updateVideoVisibility({
    id: videoId,
    visibility,
  });

  const updated = await findVideoById(videoId);
  return enrichVideo(updated);
}

async function patchUserTags(videoId, currentUserId, tags) {
  const video = await findVideoById(videoId);
  if (!video) {
    const error = new Error("Video not found");
    error.status = 404;
    throw error;
  }

  assertOwner(video, currentUserId);

  const normalized = normalizeTags(tags);
  await replaceUserTags(videoId, normalized);

  const updated = await findVideoById(videoId);
  return enrichVideo(updated);
}

async function getFeedVideos(currentUserId) {
  const friendIds = await findFriendIdsByUserId(currentUserId);

  const candidateUserIds = [...new Set([currentUserId, ...friendIds])];

  const videos = await findFeedVideosByUserIds(candidateUserIds);

  const visibleVideos = [];
  for (const video of videos) {
    const allowed = await canViewVideo(video, currentUserId);
    if (allowed) {
      visibleVideos.push(video);
    }
  }

  return Promise.all(visibleVideos.map(enrichVideo));
}

async function getCommunityVideos() {
  const videos = await findPublicVideos();
  return Promise.all(videos.map(enrichVideo));
}

async function assertCanReactToVideo(videoId, currentUserId) {
  const video = await findVideoById(videoId);

  if (!video) {
    const error = new Error("Video not found");
    error.status = 404;
    throw error;
  }

  if (video.visibility === "PRIVATE") {
    const error = new Error("Cannot like a private video");
    error.status = 403;
    throw error;
  }

  const allowed = await canViewVideo(video, currentUserId);
  if (!allowed) {
    const error = new Error("Forbidden");
    error.status = 403;
    throw error;
  }

  return video;
}

async function likeVideo(videoId, currentUserId) {
  const video = await assertCanReactToVideo(videoId, currentUserId);
  const result = await addLike(videoId, currentUserId);

  if (result?.inserted) {
    await createLikeNotification({
      ownerId: video.user_id,
      actorId: currentUserId,
      videoId,
    });
  }

  return getLikes(videoId, currentUserId);
}

async function unlikeVideo(videoId, currentUserId) {
  await assertCanReactToVideo(videoId, currentUserId);
  await removeLike(videoId, currentUserId);

  return getLikes(videoId, currentUserId);
}

async function getLikes(videoId, currentUserId) {
  const video = await findVideoById(videoId);

  if (!video) {
    const error = new Error("Video not found");
    error.status = 404;
    throw error;
  }

  const allowed = await canViewVideo(video, currentUserId);
  if (!allowed) {
    const error = new Error("Forbidden");
    error.status = 403;
    throw error;
  }

  const [count, liked] = await Promise.all([
    countLikes(videoId),
    isLiked(videoId, currentUserId),
  ]);

  return { count, liked };
}

function normalizeCommentContent(content) {
  const normalized = String(content || "").trim();

  if (!normalized) {
    const error = new Error("Comment content is required");
    error.status = 400;
    throw error;
  }

  if (normalized.length > 500) {
    const error = new Error("Comment must be 500 characters or less");
    error.status = 400;
    throw error;
  }

  return normalized;
}

function formatComment(row) {
  return {
    id: row.id,
    videoId: row.video_id,
    userId: row.user_id,
    username: row.username ?? null,
    parentId: row.parent_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    replies: [],
  };
}

function buildCommentTree(rows) {
  const commentMap = new Map();
  const roots = [];

  for (const row of rows) {
    const comment = formatComment(row);
    commentMap.set(comment.id, comment);
  }

  for (const comment of commentMap.values()) {
    if (comment.parentId && commentMap.has(comment.parentId)) {
      commentMap.get(comment.parentId).replies.push(comment);
    } else {
      roots.push(comment);
    }
  }

  return roots;
}

async function assertCanViewVideoById(videoId, currentUserId) {
  const video = await findVideoById(videoId);

  if (!video) {
    const error = new Error("Video not found");
    error.status = 404;
    throw error;
  }

  const allowed = await canViewVideo(video, currentUserId);
  if (!allowed) {
    const error = new Error("Forbidden");
    error.status = 403;
    throw error;
  }

  return video;
}

async function getComments(videoId, currentUserId) {
  await assertCanViewVideoById(videoId, currentUserId);
  const rows = await findCommentsByVideoId(videoId);
  return buildCommentTree(rows);
}

async function createComment(videoId, currentUserId, content, parentId = null) {
  const video = await assertCanViewVideoById(videoId, currentUserId);
  const normalizedContent = normalizeCommentContent(content);
  const normalizedParentId = parentId ? Number(parentId) : null;
  let parent = null;

  if (normalizedParentId) {
    parent = await findCommentById(normalizedParentId);
    if (!parent || Number(parent.video_id) !== Number(videoId)) {
      const error = new Error("Parent comment not found");
      error.status = 404;
      throw error;
    }

    if (parent.parent_id) {
      const error = new Error("Nested replies are not supported");
      error.status = 400;
      throw error;
    }
  }

  await insertComment({
    videoId,
    userId: currentUserId,
    parentId: normalizedParentId,
    content: normalizedContent,
  });

  if (parent) {
    await createReplyNotification({
      ownerId: parent.user_id,
      actorId: currentUserId,
      videoId,
    });
  } else {
    await createCommentNotification({
      ownerId: video.user_id,
      actorId: currentUserId,
      videoId,
    });
  }

  return getComments(videoId, currentUserId);
}

async function patchComment(videoId, commentId, currentUserId, content) {
  await assertCanViewVideoById(videoId, currentUserId);

  const comment = await findCommentById(commentId);
  if (!comment || Number(comment.video_id) !== Number(videoId)) {
    const error = new Error("Comment not found");
    error.status = 404;
    throw error;
  }

  if (Number(comment.user_id) !== Number(currentUserId)) {
    const error = new Error("Forbidden");
    error.status = 403;
    throw error;
  }

  const normalizedContent = normalizeCommentContent(content);
  await updateComment({ commentId, content: normalizedContent });

  return getComments(videoId, currentUserId);
}

async function deleteComment(videoId, commentId, currentUserId) {
  await assertCanViewVideoById(videoId, currentUserId);

  const comment = await findCommentById(commentId);
  if (!comment || Number(comment.video_id) !== Number(videoId)) {
    const error = new Error("Comment not found");
    error.status = 404;
    throw error;
  }

  if (Number(comment.user_id) !== Number(currentUserId)) {
    const error = new Error("Forbidden");
    error.status = 403;
    throw error;
  }

  await softDeleteComment(commentId);
  return getComments(videoId, currentUserId);
}

async function deleteVideo(videoId, currentUserId) {
  const video = await findVideoById(videoId);

  if (!video) {
    const error = new Error("Video not found");
    error.status = 404;
    throw error;
  }

  assertOwner(video, currentUserId);

  await deleteVideoById(videoId);
}

module.exports = {
  getMyVideos,
  getVideoDetail,
  patchVisibility,
  patchUserTags,
  getFeedVideos,
  getCommunityVideos,
  likeVideo,
  unlikeVideo,
  getLikes,
  getComments,
  createComment,
  patchComment,
  deleteComment,
  deleteVideo,
};
