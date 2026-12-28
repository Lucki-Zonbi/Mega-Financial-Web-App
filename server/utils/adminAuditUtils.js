const AuditLog = require(
  "../models/AuditLog"
);

async function recordAdminAuditEvent({
  administratorId,
  administratorRole,
  clientId,
  action,
  resourceType,
  resourceId,
  previousStatus,
  newStatus,
  session = null
}) {
  const auditData = {
    administrator:
      administratorId,

    administratorRole,

    client:
      clientId,

    action,

    resourceType,

    resourceId,

    previousStatus,

    newStatus
  };

  if (session) {
    const [auditRecord] =
      await AuditLog.create(
        [auditData],
        { session }
      );

    return auditRecord;
  }

  return AuditLog.create(auditData);
}

module.exports = {
  recordAdminAuditEvent
};
