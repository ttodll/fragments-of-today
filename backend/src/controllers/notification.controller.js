const notificationService = require("../services/notification.service");

async function getMyNotifications(req, res, next) {
  try {
    const result = await notificationService.getMyNotifications(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function readNotification(req, res, next) {
  try {
    const result = await notificationService.readNotification(
      Number(req.params.id),
      req.user.id
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function readAllNotifications(req, res, next) {
  try {
    const result = await notificationService.readAllNotifications(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMyNotifications,
  readNotification,
  readAllNotifications,
};
