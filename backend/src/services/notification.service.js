const {
  createNotification,
  findNotificationsByUserId,
  countUnreadNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} = require("../db/repositories/notification.repository");

function toDto(row) {
  return {
    id: row.id,
    userId: row.user_id,
    actorId: row.actor_id,
    actorUsername: row.actor_username,
    videoId: row.video_id,
    type: row.type,
    message: row.message,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

async function createLikeNotification({ ownerId, actorId, videoId }) {
  if (!ownerId || !actorId || Number(ownerId) === Number(actorId)) {
    return null;
  }

  return createNotification({
    userId: ownerId,
    actorId,
    videoId,
    type: "LIKE",
    message: "liked your memory",
  });
}

async function createCommentNotification({ ownerId, actorId, videoId }) {
  if (!ownerId || !actorId || Number(ownerId) === Number(actorId)) {
    return null;
  }

  return createNotification({
    userId: ownerId,
    actorId,
    videoId,
    type: "COMMENT",
    message: "commented on your memory",
  });
}

async function createReplyNotification({ ownerId, actorId, videoId }) {
  if (!ownerId || !actorId || Number(ownerId) === Number(actorId)) {
    return null;
  }

  return createNotification({
    userId: ownerId,
    actorId,
    videoId,
    type: "REPLY",
    message: "replied to your comment",
  });
}

async function getMyNotifications(userId) {
  const [rows, unreadCount] = await Promise.all([
    findNotificationsByUserId(userId),
    countUnreadNotifications(userId),
  ]);

  return {
    unreadCount,
    notifications: rows.map(toDto),
  };
}

async function readNotification(id, userId) {
  await markNotificationAsRead({ id, userId });
  return getMyNotifications(userId);
}

async function readAllNotifications(userId) {
  await markAllNotificationsAsRead(userId);
  return getMyNotifications(userId);
}

module.exports = {
  createLikeNotification,
  createCommentNotification,
  createReplyNotification,
  getMyNotifications,
  readNotification,
  readAllNotifications,
};
