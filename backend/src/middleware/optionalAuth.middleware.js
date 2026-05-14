const { verifyAccessToken } = require("../utils/jwt");

function optionalAuthMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next();
    }

    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);

    req.user = {
      id: payload.sub,
      email: payload.email,
      username: payload.username,
    };

    return next();
  } catch {
    return next();
  }
}

module.exports = {
  optionalAuthMiddleware,
};
