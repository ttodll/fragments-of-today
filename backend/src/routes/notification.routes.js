const express = require("express");
const { authMiddleware } = require("../middleware/auth.middleware");

const {
  getMyNotifications,
  readNotification,
  readAllNotifications,
} = require("../controllers/notification.controller");

const router = express.Router();

router.get("/", authMiddleware, getMyNotifications);
router.patch("/read-all", authMiddleware, readAllNotifications);
router.patch("/:id/read", authMiddleware, readNotification);

module.exports = router;
