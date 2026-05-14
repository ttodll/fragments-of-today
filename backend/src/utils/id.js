function toPositiveInt(value, fieldName = "id") {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed <= 0) {
    const error = new Error(`${fieldName} must be a positive integer`);
    error.status = 400;
    throw error;
  }

  return parsed;
}

module.exports = {
  toPositiveInt,
};
