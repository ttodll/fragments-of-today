const express = require("express");
const authController = require("../controllers/auth.controller");
const { authMiddleware } = require("../middleware/auth.middleware");

const router = express.Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/logout", authController.logout);
router.post("/refresh", authController.refresh);
router.post("/find-account", authController.findAccount);
router.get("/me", authMiddleware, authController.me);
router.patch("/password", authMiddleware, authController.changePassword);
router.delete("/me", authMiddleware, authController.deleteAccount);

module.exports = router;
