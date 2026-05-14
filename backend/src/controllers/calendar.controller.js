const calendarService = require("../services/calendar.service");

async function getCalendarSummary(req, res, next) {
  try {
    const result = await calendarService.getCalendarSummary(
      req.user.id,
      String(req.query.month || "")
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function getVideosByDate(req, res, next) {
  try {
    const result = await calendarService.getVideosByDate(
      req.user.id,
      String(req.params.date || "")
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getCalendarSummary,
  getVideosByDate,
};
