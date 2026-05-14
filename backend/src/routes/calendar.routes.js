const express = require("express");
const { authMiddleware } = require("../middleware/auth.middleware");
const calendarController = require("../controllers/calendar.controller");

const router = express.Router();

router.use(authMiddleware);
router.get("/summary", calendarController.getCalendarSummary);
router.get("/date/:date", calendarController.getVideosByDate);

module.exports = router;
