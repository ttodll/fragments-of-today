const express = require("express");
const { authMiddleware } = require("../middleware/auth.middleware");
const usersController = require("../controllers/users.controller");

const router = express.Router();

router.use(authMiddleware);
router.get("/me", usersController.getMe);
router.get("/search", usersController.searchUsers);

module.exports = router;
