const express = require("express");
const router = express.Router();

const { authMiddleware } = require("../middleware/auth.middleware");
const { searchVideos } = require("../controllers/search.controller");

router.get("/", authMiddleware, searchVideos);

module.exports = router;
