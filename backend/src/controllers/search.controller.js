const searchService = require("../services/search.service");

async function searchVideos(req, res, next) {
  try {
    const userId = req.user.id;
    const q = String(req.query.q || "");
    const date = String(req.query.date || "");
    const emotion = String(req.query.emotion || "");

    const videos = await searchService.searchMyVideos({
      userId,
      q,
      date,
      emotion,
    });

    res.json(videos);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  searchVideos,
};
