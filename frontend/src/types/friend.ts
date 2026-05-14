export type Friend = {
  id: number;
  username?: string;
  email?: string;
  friended_at?: string;
  friendedAt?: string;
};

export type FriendRequest = {
  id: number;
  sender_id?: number;
  senderId?: number;
  sender_username?: string;
  senderUsername?: string;
  sender_email?: string;
  senderEmail?: string;
  receiver_id?: number;
  receiverId?: number;
  status?: string;
  created_at?: string;
  createdAt?: string;
};

export type ActionResult = {
  success: boolean;
};
