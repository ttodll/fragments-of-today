const tagService = require("../services/tag.service");

async function getMyTags(req, res, next) {
  try {
    const result = await tagService.getMyTags(req.user.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

async function getVideosByTag(req, res, next) {
  try {
    const result = await tagService.getVideosByTag(
      req.user.id,
      String(req.params.tag || "")
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMyTags,
  getVideosByTag,
};
