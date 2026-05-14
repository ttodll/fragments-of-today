export type NotificationType = "LIKE" | "COMMENT" | "REPLY" | string;

export type AppNotification = {
  id: number;
  userId: number;
  actorUserId: number | null;
  actorUsername: string | null;
  videoId: number | null;
  commentId: number | null;
  type: NotificationType;
  message: string;
  readAt: string | null;
  createdAt: string;
};

export type NotificationsResponse = {
  notifications: AppNotification[];
  unreadCount: number;
};
