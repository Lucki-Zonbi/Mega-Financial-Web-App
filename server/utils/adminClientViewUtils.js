const DEFAULT_ADMIN_CLIENT_LIMIT = 10;
const MAX_ADMIN_CLIENT_LIMIT = 25;

function escapeRegularExpression(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasOnlyAllowedQueryFields(query, allowedFields) {
  if (query === null || typeof query !== "object" || Array.isArray(query)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(query);

  if (prototype !== Object.prototype && prototype !== null) {
    return false;
  }

  return Object.keys(query).every((field) =>
    allowedFields.includes(field)
  );
}

function parseBoundedPositiveInteger(
  value,
  fallback,
  maximum = 10000
) {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== "string" || !/^[1-9][0-9]*$/.test(value)) {
    return null;
  }

  const parsedValue = Number(value);

  if (!Number.isSafeInteger(parsedValue) || parsedValue > maximum) {
    return null;
  }

  return parsedValue;
}

function parseAdminClientSearch(value) {
  if (
    typeof value !== "string" ||
    value.length > 100 ||
    /[\x00-\x1f\x7f]/.test(value)
  ) {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}

function buildSafeExecutiveClientStatus(user, administratorRole) {
  if (administratorRole !== "executive_admin") {
    return {};
  }

  return {
    isArchived: user.isArchived === true,
    isLoginBlocked: user.isLoginBlocked === true
  };
}

function buildSafeClientDirectoryEntry(user, administratorRole) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    isEmailVerified: user.isEmailVerified,
    twoFactorEnabled: user.twoFactorEnabled,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,

    ...buildSafeExecutiveClientStatus(
      user,
      administratorRole
    )
  };
}

function buildSafeClientAccountSummary(user, administratorRole) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    twoFactorEnabled: user.twoFactorEnabled,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,

    ...buildSafeExecutiveClientStatus(
      user,
      administratorRole
    )
  };
}

module.exports = {
  DEFAULT_ADMIN_CLIENT_LIMIT,
  MAX_ADMIN_CLIENT_LIMIT,
  escapeRegularExpression,
  hasOnlyAllowedQueryFields,
  parseBoundedPositiveInteger,
  parseAdminClientSearch,
  buildSafeClientDirectoryEntry,
  buildSafeClientAccountSummary
};
