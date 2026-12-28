const crypto = require("crypto");

const CLIENT_ID_PATTERN =
  /^MF-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/;

function generateClientId() {
  const randomValue = crypto
    .randomBytes(6)
    .toString("hex")
    .toUpperCase();

  return [
    "MF",
    randomValue.slice(0, 4),
    randomValue.slice(4, 8),
    randomValue.slice(8, 12)
  ].join("-");
}

function isValidClientId(value) {
  return (
    typeof value === "string" &&
    CLIENT_ID_PATTERN.test(value)
  );
}

module.exports = {
  generateClientId,
  isValidClientId
};
