const {
  createUser,
  findUserByEmail,
  findUserByUsername,
  findUserById,
  findUserByEmailOrUsername,
  updateUserPassword,
  deleteUserById,
} = require("../db/repositories/user.repository");
const {
  createRefreshToken,
  findRefreshTokenByHash,
  revokeRefreshTokenByHash,
} = require("../db/repositories/refreshToken.repository");
const { hashPassword, comparePassword } = require("../utils/password");
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require("../utils/jwt");

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function toSafeUser(user) {
  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    createdAt: user.created_at || user.createdAt,
  };
}

async function register({ email, username, password }) {
  if (!email || !username || !password) {
    const error = new Error("Email, username, and password are required");
    error.status = 400;
    throw error;
  }

  if (password.length < 6) {
    const error = new Error("Password must be at least 6 characters");
    error.status = 400;
    throw error;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedUsername = String(username).trim();

  const existingEmail = await findUserByEmail(normalizedEmail);
  if (existingEmail) {
    const error = new Error("Email already exists");
    error.status = 409;
    throw error;
  }

  const existingUsername = await findUserByUsername(normalizedUsername);
  if (existingUsername) {
    const error = new Error("Username already exists");
    error.status = 409;
    throw error;
  }

  const passwordHash = await hashPassword(password);
  const createdAt = new Date().toISOString();

  const user = await createUser({
    email: normalizedEmail,
    username: normalizedUsername,
    passwordHash,
    createdAt,
  });

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    createdAt: user.createdAt,
  };
}

async function login({ email, password }) {
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();
  const user = await findUserByEmail(normalizedEmail);

  if (!user) {
    const error = new Error("Invalid email or password");
    error.status = 401;
    throw error;
  }

  const matched = await comparePassword(password, user.password_hash);
  if (!matched) {
    const error = new Error("Invalid email or password");
    error.status = 401;
    throw error;
  }

  const safeUser = {
    id: user.id,
    email: user.email,
    username: user.username,
  };

  const accessToken = signAccessToken(safeUser);
  const refreshToken = signRefreshToken(safeUser);

  await createRefreshToken({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: addDays(new Date(), 7).toISOString(),
    createdAt: new Date().toISOString(),
  });

  return {
    user: safeUser,
    accessToken,
    refreshToken,
  };
}

async function getMe(userId) {
  const user = await findUserById(userId);

  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }

  return toSafeUser(user);
}

async function findAccount({ keyword }) {
  const normalizedKeyword = String(keyword || "").trim();

  if (!normalizedKeyword) {
    const error = new Error("Email or username is required");
    error.status = 400;
    throw error;
  }

  const user = await findUserByEmailOrUsername(normalizedKeyword.toLowerCase());
  const fallbackUser =
    user || (await findUserByEmailOrUsername(normalizedKeyword));

  if (!fallbackUser) {
    return { found: false };
  }

  return {
    found: true,
    user: toSafeUser(fallbackUser),
  };
}

async function changePassword({ userId, currentPassword, newPassword }) {
  if (!currentPassword || !newPassword) {
    const error = new Error("Current password and new password are required");
    error.status = 400;
    throw error;
  }

  if (newPassword.length < 6) {
    const error = new Error("New password must be at least 6 characters");
    error.status = 400;
    throw error;
  }

  const user = await findUserById(userId);
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }

  const matched = await comparePassword(currentPassword, user.password_hash);
  if (!matched) {
    const error = new Error("Current password is incorrect");
    error.status = 401;
    throw error;
  }

  const passwordHash = await hashPassword(newPassword);
  await updateUserPassword({ userId, passwordHash });

  return { message: "Password changed" };
}

async function deleteAccount({ userId, password }) {
  if (!password) {
    const error = new Error("Password is required");
    error.status = 400;
    throw error;
  }

  const user = await findUserById(userId);
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }

  const matched = await comparePassword(password, user.password_hash);
  if (!matched) {
    const error = new Error("Password is incorrect");
    error.status = 401;
    throw error;
  }

  await deleteUserById(userId);

  return { message: "Account deleted" };
}

async function logout(refreshToken) {
  if (!refreshToken) return;

  await revokeRefreshTokenByHash(hashToken(refreshToken));
}

async function refresh(refreshToken) {
  if (!refreshToken) {
    const error = new Error("Refresh token is required");
    error.status = 401;
    throw error;
  }

  const payload = verifyRefreshToken(refreshToken);
  const tokenRow = await findRefreshTokenByHash(hashToken(refreshToken));

  if (!tokenRow || tokenRow.revoked) {
    const error = new Error("Invalid refresh token");
    error.status = 401;
    throw error;
  }

  const user = await findUserById(payload.sub);
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }

  const safeUser = {
    id: user.id,
    email: user.email,
    username: user.username,
  };

  const newAccessToken = signAccessToken(safeUser);

  return {
    user: safeUser,
    accessToken: newAccessToken,
  };
}

module.exports = {
  register,
  login,
  getMe,
  findAccount,
  changePassword,
  deleteAccount,
  logout,
  refresh,
};
