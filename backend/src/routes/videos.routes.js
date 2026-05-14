const express = require("express");
const multer = require("multer");
const path = require("path");

const { authMiddleware } = require("../middleware/auth.middleware");

const {
  uploadVideo,
  getVideos,
  getFeedVideos,
  getCommunityVideos,
  getVideoById,
  updateVisibility,
  updateUserTags,
  likeVideo,
  unlikeVideo,
  getLikes,
  getComments,
  createComment,
  updateComment,
  deleteComment,
  deleteVideo,
} = require("../controllers/videos.controller");

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../../../uploads"));
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

router.post("/", authMiddleware, upload.single("video"), uploadVideo);

router.get("/", authMiddleware, getVideos);

/**
 * Important:
 * Static routes must come before "/:id".
 * Otherwise Express treats "feed" or "community" as an id param.
 */
router.get("/feed", authMiddleware, getFeedVideos);
router.get("/community", authMiddleware, getCommunityVideos);

router.post("/:id/like", authMiddleware, likeVideo);
router.delete("/:id/like", authMiddleware, unlikeVideo);
router.get("/:id/likes", authMiddleware, getLikes);

router.get("/:id/comments", authMiddleware, getComments);
router.post("/:id/comments", authMiddleware, createComment);
router.patch("/:id/comments/:commentId", authMiddleware, updateComment);
router.delete("/:id/comments/:commentId", authMiddleware, deleteComment);

router.get("/:id", authMiddleware, getVideoById);

router.patch("/:id/visibility", authMiddleware, updateVisibility);
router.patch("/:id/user-tags", authMiddleware, updateUserTags);
router.delete("/:id", authMiddleware, deleteVideo);

module.exports = router;
