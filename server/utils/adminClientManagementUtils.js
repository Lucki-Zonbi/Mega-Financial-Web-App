function buildClientArchiveFilter(
  clientId,
  shouldArchive
) {
  return {
    _id: clientId,
    role: "client",

    isArchived: shouldArchive
      ? { $ne: true }
      : true
  };
}

function buildClientArchiveUpdate(
  shouldArchive,
  administratorId,
  timestamp = new Date()
) {
  return {
    $set: {
      isArchived: shouldArchive,

      archivedAt: shouldArchive
        ? timestamp
        : null,

      archivedBy: shouldArchive
        ? administratorId
        : null
    }
  };
}

function buildClientLoginBlockFilter(
  clientId,
  shouldBlock,
  storedSessionVersion
) {
  return {
    _id: clientId,
    role: "client",

    isLoginBlocked: shouldBlock
      ? { $ne: true }
      : true,

    sessionVersion:
      storedSessionVersion === undefined
        ? { $exists: false }
        : storedSessionVersion
  };
}

function buildClientLoginBlockUpdate(
  shouldBlock,
  administratorId,
  timestamp = new Date()
) {
  const update = {
    $set: {
      isLoginBlocked: shouldBlock,

      loginBlockedAt: shouldBlock
        ? timestamp
        : null,

      loginBlockedBy: shouldBlock
        ? administratorId
        : null
    }
  };

  if (shouldBlock) {
    update.$inc = {
      sessionVersion: 1
    };
  }

  return update;
}

function buildSafeClientManagementRecord(user) {
  return {
    id: user._id,
    clientId: user.clientId || null,
    fullName: user.fullName,
    email: user.email,

    isArchived:
      user.isArchived === true,

    archivedAt:
      user.archivedAt || null,

    isLoginBlocked:
      user.isLoginBlocked === true
  };
}

module.exports = {
  buildClientArchiveFilter,
  buildClientArchiveUpdate,
  buildClientLoginBlockFilter,
  buildClientLoginBlockUpdate,
  buildSafeClientManagementRecord
};
