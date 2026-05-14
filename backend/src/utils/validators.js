function assertNonEmptyString(value, fieldName) {
  if (typeof value !== "string" || !value.trim()) {
    const error = new Error(`${fieldName} is required`);
    error.status = 400;
    throw error;
  }

  return value.trim();
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) return [];

  return [...new Set(value.map((item) => String(item).trim()).filter(Boolean))];
}

function assertVisibility(value) {
  const normalized = String(value || "").trim().toUpperCase();
  const allowed = ["PRIVATE", "FRIENDS", "PUBLIC"];

  if (!allowed.includes(normalized)) {
    const error = new Error("Invalid visibility");
    error.status = 400;
    throw error;
  }

  return normalized;
}

module.exports = {
  assertNonEmptyString,
  normalizeStringArray,
  assertVisibility,
};
