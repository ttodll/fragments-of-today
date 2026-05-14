const { findFriendship } = require("../db/repositories/friendship.repository");

async function canViewVideo(video, viewerId) {
  if (!video) return false;

  if (viewerId && video.user_id === viewerId) {
    return true;
  }

  if (video.visibility === "PUBLIC") {
    return true;
  }

  if (video.visibility === "PRIVATE") {
    return false;
  }

  if (video.visibility === "FRIENDS") {
    if (!viewerId) return false;

    const friendship = await findFriendship(video.user_id, viewerId);
    return !!friendship;
  }

  return false;
}

function assertOwner(video, userId) {
  if (!video || video.user_id !== userId) {
    const error = new Error("Forbidden");
    error.status = 403;
    throw error;
  }
}

module.exports = {
  canViewVideo,
  assertOwner,
};
