const {
  findUserById,
  findUsersByKeyword,
} = require("../db/repositories/user.repository");
const { assertNonEmptyString } = require("../utils/validators");

async function getMe(userId) {
  const user = await findUserById(userId);

  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    createdAt: user.created_at,
  };
}

async function searchUsers(keyword, currentUserId) {
  const q = assertNonEmptyString(keyword, "q");
  const rows = await findUsersByKeyword(q, currentUserId);

  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    username: row.username,
    createdAt: row.created_at,
  }));
}

module.exports = {
  getMe,
  searchUsers,
};
