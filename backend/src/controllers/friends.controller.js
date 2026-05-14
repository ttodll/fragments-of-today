const friendService = require("../services/friend.service");

async function sendRequest(req, res, next) {
  try {
    const { receiverId, receiverIdentifier } = req.body;

    const result = receiverIdentifier
      ? await friendService.sendFriendRequestByIdentifier(
          req.user.id,
          receiverIdentifier
        )
      : await friendService.sendFriendRequest(req.user.id, Number(receiverId));

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function getReceivedRequests(req, res, next) {
  try {
    const result = await friendService.getReceivedRequests(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function acceptRequest(req, res, next) {
  try {
    const result = await friendService.acceptFriendRequest(
      req.user.id,
      Number(req.params.requestId)
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function rejectRequest(req, res, next) {
  try {
    const result = await friendService.rejectFriendRequest(
      req.user.id,
      Number(req.params.requestId)
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function getFriends(req, res, next) {
  try {
    const result = await friendService.getFriends(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function removeFriend(req, res, next) {
  try {
    const result = await friendService.removeFriend(
      req.user.id,
      Number(req.params.friendId)
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  sendRequest,
  getReceivedRequests,
  acceptRequest,
  rejectRequest,
  getFriends,
  removeFriend,
};
