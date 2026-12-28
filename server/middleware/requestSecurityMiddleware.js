const MAX_BODY_DEPTH = 32;

const FORBIDDEN_KEYS = new Set([
  "__proto__",
  "constructor",
  "prototype"
]);

function isPlainRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

function isSafeKey(key) {
  return (
    key.length > 0 &&
    !FORBIDDEN_KEYS.has(key) &&
    !key.includes("$") &&
    !key.includes(".") &&
    !key.includes("[") &&
    !key.includes("]") &&
    !/[\x00-\x1f\x7f]/.test(key)
  );
}

function isSafeBodyValue(value, depth = 0) {
  if (depth > MAX_BODY_DEPTH) {
    return false;
  }

  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return true;
  }

  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  if (Array.isArray(value)) {
    return Object.entries(value).every(([key, item]) =>
      /^(0|[1-9][0-9]*)$/.test(key) &&
      isSafeBodyValue(item, depth + 1)
    );
  }

  if (!isPlainRecord(value)) {
    return false;
  }

  return Object.entries(value).every(([key, item]) =>
    isSafeKey(key) &&
    isSafeBodyValue(item, depth + 1)
  );
}

function isSafeRawQuery(originalUrl) {
  if (typeof originalUrl !== "string") {
    return false;
  }

  const questionMark = originalUrl.indexOf("?");

  if (questionMark === -1) {
    return true;
  }

  const parameters = new URLSearchParams(
    originalUrl.slice(questionMark + 1)
  );

  const seen = new Set();

  for (const key of parameters.keys()) {
    if (!isSafeKey(key) || seen.has(key)) {
      return false;
    }

    seen.add(key);
  }

  return true;
}

function isSafeParsedQuery(query) {
  return (
    isPlainRecord(query) &&
    Object.entries(query).every(([key, value]) =>
      isSafeKey(key) &&
      typeof value === "string"
    )
  );
}

function rejectUnsafeRequestData(req, res, next) {
  const body = req.body;

  if (
    !isSafeRawQuery(req.originalUrl) ||
    !isSafeParsedQuery(req.query) ||
    (
      body !== undefined &&
      (!isPlainRecord(body) || !isSafeBodyValue(body))
    )
  ) {
    return res.status(400).json({
      success: false,
      code: "INVALID_REQUEST_STRUCTURE",
      message: "The request contains invalid fields or parameters."
    });
  }

  return next();
}

module.exports = rejectUnsafeRequestData;
