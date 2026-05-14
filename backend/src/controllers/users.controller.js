const userService = require("../services/user.service");

async function getMe(req, res, next) {
  try {
    const user = await userService.getMe(req.user.id);
    res.json(user);
  } catch (error) {
    next(error);
  }
}

async function searchUsers(req, res, next) {
  try {
    const users = await userService.searchUsers(String(req.query.q || ""), req.user.id);
    res.json(users);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMe,
  searchUsers,
};
