const {
  findUserById,
  findUserByUsernameOrEmail,
} = require("../db/repositories/user.repository");
const {
  createFriendRequest,
  findPendingRequest,
  findRequestById,
  updateRequestStatus,
  findReceivedRequestsByUserId,
} = require("../db/repositories/friendRequest.repository");
const {
  createFriendship,
  findFriendship,
  findFriendsByUserId,
  deleteFriendship,
} = require("../db/repositories/friendship.repository");

function normalizeIdentifier(identifier) {
  return String(identifier || "").trim();
}

async function resolveReceiver(receiverIdentifier) {
  const identifier = normalizeIdentifier(receiverIdentifier);

  if (!identifier) {
    const error = new Error("Enter a username or email.");
    error.status = 400;
    throw error;
  }

  if (/^\d+$/.test(identifier)) {
    return findUserById(Number(identifier));
  }

  return findUserByUsernameOrEmail(identifier);
}

async function sendFriendRequest(currentUserId, receiverId) {
  if (!Number.isInteger(receiverId) || receiverId <= 0) {
    const error = new Error("Invalid receiver id");
    error.status = 400;
    throw error;
  }

  return sendFriendRequestByResolvedUserId(currentUserId, receiverId);
}

async function sendFriendRequestByIdentifier(
  currentUserId,
  receiverIdentifier
) {
  const receiver = await resolveReceiver(receiverIdentifier);

  if (!receiver) {
    const error = new Error("User not found. Try a username or email.");
    error.status = 404;
    throw error;
  }

  return sendFriendRequestByResolvedUserId(currentUserId, Number(receiver.id));
}

async function sendFriendRequestByResolvedUserId(currentUserId, receiverId) {
  if (currentUserId === receiverId) {
    const error = new Error("You cannot send a friend request to yourself");
    error.status = 400;
    throw error;
  }

  const receiver = await findUserById(receiverId);
  if (!receiver) {
    const error = new Error("Receiver not found");
    error.status = 404;
    throw error;
  }

  const friendship = await findFriendship(currentUserId, receiverId);
  if (friendship) {
    const error = new Error("Already friends");
    error.status = 409;
    throw error;
  }

  const pendingDirect = await findPendingRequest(currentUserId, receiverId);
  if (pendingDirect) {
    const error = new Error("Friend request already sent");
    error.status = 409;
    throw error;
  }

  const pendingReverse = await findPendingRequest(receiverId, currentUserId);
  if (pendingReverse) {
    const error = new Error(
      "There is already a pending request from that user"
    );
    error.status = 409;
    throw error;
  }

  return createFriendRequest({
    senderId: currentUserId,
    receiverId,
    status: "PENDING",
    createdAt: new Date().toISOString(),
  });
}

async function getReceivedRequests(currentUserId) {
  return findReceivedRequestsByUserId(currentUserId);
}

async function acceptFriendRequest(currentUserId, requestId) {
  const request = await findRequestById(requestId);

  if (!request) {
    const error = new Error("Friend request not found");
    error.status = 404;
    throw error;
  }

  if (request.receiver_id !== currentUserId) {
    const error = new Error("Forbidden");
    error.status = 403;
    throw error;
  }

  if (request.status !== "PENDING") {
    const error = new Error("Friend request is not pending");
    error.status = 409;
    throw error;
  }

  const friendship = await findFriendship(
    request.sender_id,
    request.receiver_id
  );
  if (!friendship) {
    await createFriendship({
      user1Id: request.sender_id,
      user2Id: request.receiver_id,
      createdAt: new Date().toISOString(),
    });
  }

  await updateRequestStatus({
    id: requestId,
    status: "ACCEPTED",
    respondedAt: new Date().toISOString(),
  });

  return { success: true };
}

async function rejectFriendRequest(currentUserId, requestId) {
  const request = await findRequestById(requestId);

  if (!request) {
    const error = new Error("Friend request not found");
    error.status = 404;
    throw error;
  }

  if (request.receiver_id !== currentUserId) {
    const error = new Error("Forbidden");
    error.status = 403;
    throw error;
  }

  if (request.status !== "PENDING") {
    const error = new Error("Friend request is not pending");
    error.status = 409;
    throw error;
  }

  await updateRequestStatus({
    id: requestId,
    status: "REJECTED",
    respondedAt: new Date().toISOString(),
  });

  return { success: true };
}

async function getFriends(currentUserId) {
  return findFriendsByUserId(currentUserId);
}

async function removeFriend(currentUserId, friendId) {
  if (!Number.isInteger(friendId) || friendId <= 0) {
    const error = new Error("Invalid friend id");
    error.status = 400;
    throw error;
  }

  const friendship = await findFriendship(currentUserId, friendId);
  if (!friendship) {
    const error = new Error("Friendship not found");
    error.status = 404;
    throw error;
  }

  await deleteFriendship(currentUserId, friendId);
  return { success: true };
}

module.exports = {
  sendFriendRequest,
  sendFriendRequestByIdentifier,
  getReceivedRequests,
  acceptFriendRequest,
  rejectFriendRequest,
  getFriends,
  removeFriend,
};
