const express = require("express");
const { authMiddleware } = require("../middleware/auth.middleware");
const tagsController = require("../controllers/tags.controller");

const router = express.Router();

router.use(authMiddleware);
router.get("/", tagsController.getMyTags);
router.get("/:tag", tagsController.getVideosByTag);

module.exports = router;
