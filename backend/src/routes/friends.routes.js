const express = require("express");
const { authMiddleware } = require("../middleware/auth.middleware");
const friendsController = require("../controllers/friends.controller");

const router = express.Router();

router.use(authMiddleware);

router.post("/requests", friendsController.sendRequest);
router.get("/requests", friendsController.getReceivedRequests);
router.post("/requests/:requestId/accept", friendsController.acceptRequest);
router.post("/requests/:requestId/reject", friendsController.rejectRequest);
router.get("/", friendsController.getFriends);

module.exports = router;
