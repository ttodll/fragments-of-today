const { processVideo } = require("../jobs/processVideo.job");
const { processImage } = require("../jobs/processImage.job");

const {
  createVideo,
  updateVideoProcessingFields,
} = require("../db/repositories/video.repository");

const { insertAiTags } = require("../db/repositories/videoAiTag.repository");

const {
  insertUserTags,
} = require("../db/repositories/videoUserTag.repository");

const {
  insertSegments,
} = require("../db/repositories/videoSegment.repository");

const videoService = require("../services/video.service");

function parseUserTags(rawUserTags) {
  if (!rawUserTags) return [];

  try {
    const parsed = JSON.parse(rawUserTags);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getMediaType(file) {
  const mimetype = file?.mimetype || "";
  if (mimetype.startsWith("image/")) return "IMAGE";
  return "VIDEO";
}

async function uploadVideo(req, res, next) {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ message: "video or image file is required" });
    }

    const userId = req.user.id;
    const filename = req.file.filename;
    const visibility = req.body.visibility || "PRIVATE";
    const userTags = parseUserTags(req.body.userTags);
    const createdAt = new Date().toISOString();
    const mediaType = getMediaType(req.file);

    const video = await createVideo({
      userId,
      fileName: filename,
      thumbnailFileName: mediaType === "IMAGE" ? filename : "",
      createdAt,
      visibility,
      status: "PROCESSING",
      type: mediaType,
    });

    if (mediaType === "IMAGE") {
      const result = await processImage({
        id: video.id,
        file: filename,
      });

      await updateVideoProcessingFields({
        id: video.id,
        thumbnailFileName: result.thumbnailFile,
        audioFileName: "",
        subtitleFileName: "",
        transcript: "",
        summary: result.summary,
        emotion: result.emotion,
        status: result.status,
        errorMessage: result.error,
      });

      await insertAiTags(video.id, result.keywords || []);
      await insertUserTags(video.id, userTags);
      await insertSegments(video.id, []);

      return res.status(201).json({
        id: video.id,
        status: result.status,
      });
    }

    const result = await processVideo({
      id: video.id,
      file: filename,
    });

    await updateVideoProcessingFields({
      id: video.id,
      thumbnailFileName: result.thumbnailFile,
      audioFileName: result.audioFile,
      subtitleFileName: result.subtitleFile,
      transcript: result.transcript,
      summary: result.summary,
      emotion: result.emotion,
      status: result.status,
      errorMessage: result.error,
    });

    await insertAiTags(video.id, result.keywords || []);
    await insertUserTags(video.id, userTags);
    await insertSegments(video.id, result.segments || []);

    return res.status(201).json({
      id: video.id,
      status: result.status,
    });
  } catch (error) {
    next(error);
  }
}

async function getVideos(req, res, next) {
  try {
    const videos = await videoService.getMyVideos(req.user.id);
    res.json(videos);
  } catch (error) {
    next(error);
  }
}

async function getFeedVideos(req, res, next) {
  try {
    const videos = await videoService.getFeedVideos(req.user.id);
    res.json(videos);
  } catch (error) {
    next(error);
  }
}

async function getCommunityVideos(req, res, next) {
  try {
    const videos = await videoService.getCommunityVideos();
    res.json(videos);
  } catch (error) {
    next(error);
  }
}

async function getVideoById(req, res, next) {
  try {
    const video = await videoService.getVideoDetail(
      Number(req.params.id),
      req.user.id
    );
    res.json(video);
  } catch (error) {
    next(error);
  }
}

async function updateVisibility(req, res, next) {
  try {
    const { visibility } = req.body;

    const updated = await videoService.patchVisibility(
      Number(req.params.id),
      req.user.id,
      visibility
    );

    res.json(updated);
  } catch (error) {
    next(error);
  }
}

async function updateUserTags(req, res, next) {
  try {
    const { userTags, tags } = req.body;

    const updated = await videoService.patchUserTags(
      Number(req.params.id),
      req.user.id,
      userTags ?? tags ?? []
    );

    res.json(updated);
  } catch (error) {
    next(error);
  }
}

async function likeVideo(req, res, next) {
  try {
    const result = await videoService.likeVideo(
      Number(req.params.id),
      req.user.id
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function unlikeVideo(req, res, next) {
  try {
    const result = await videoService.unlikeVideo(
      Number(req.params.id),
      req.user.id
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function getLikes(req, res, next) {
  try {
    const result = await videoService.getLikes(
      Number(req.params.id),
      req.user.id
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function getComments(req, res, next) {
  try {
    const comments = await videoService.getComments(
      Number(req.params.id),
      req.user.id
    );

    res.json(comments);
  } catch (error) {
    next(error);
  }
}

async function createComment(req, res, next) {
  try {
    const comments = await videoService.createComment(
      Number(req.params.id),
      req.user.id,
      req.body.content,
      req.body.parentId ?? null
    );

    res.status(201).json(comments);
  } catch (error) {
    next(error);
  }
}

async function updateComment(req, res, next) {
  try {
    const comments = await videoService.patchComment(
      Number(req.params.id),
      Number(req.params.commentId),
      req.user.id,
      req.body.content
    );

    res.json(comments);
  } catch (error) {
    next(error);
  }
}

async function deleteComment(req, res, next) {
  try {
    const comments = await videoService.deleteComment(
      Number(req.params.id),
      Number(req.params.commentId),
      req.user.id
    );

    res.json(comments);
  } catch (error) {
    next(error);
  }
}

async function deleteVideo(req, res, next) {
  try {
    await videoService.deleteVideo(Number(req.params.id), req.user.id);
    return res.status(204).end();
  } catch (error) {
    next(error);
  }
}

module.exports = {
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
};
