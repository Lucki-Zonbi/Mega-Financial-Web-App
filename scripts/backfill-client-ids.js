const {
  generateClientId,
  isValidClientId
} = require("../server/utils/clientIdUtils");

const INDEX_NAME = "unique_mega_financial_client_id";
const MAX_ATTEMPTS = 5;

class BackfillSafetyError extends Error {}

function parseBackfillArgs(args) {
  const [
    databaseFlag,
    database,
    mode = "--dry-run",
    confirmFlag,
    confirmedDatabase
  ] = args;

  if (
    databaseFlag !== "--database" ||
    typeof database !== "string" ||
    !/^[A-Za-z0-9_-]{1,63}$/.test(database)
  ) {
    throw new BackfillSafetyError(
      "Specify the expected database with --database NAME."
    );
  }

  if (mode === "--dry-run" && args.length <= 3) {
    return { database, apply: false };
  }

  if (
    mode === "--apply" &&
    args.length === 5 &&
    confirmFlag === "--confirm-database" &&
    confirmedDatabase === database
  ) {
    return { database, apply: true };
  }

  throw new BackfillSafetyError(
    "Use --dry-run or --apply --confirm-database NAME."
  );
}

function assertTargetDatabase(actual, expected) {
  if (actual !== expected) {
    throw new BackfillSafetyError(
      "Connected database does not match the expected database. Stopping."
    );
  }
}

function hasRequiredClientIdIndex(indexes) {
  return indexes.some(index => {
    const partial = index.partialFilterExpression;
    const type = partial?.clientId?.$type;

    return (
      index.name === INDEX_NAME &&
      index.unique === true &&
      Object.keys(index.key || {}).length === 1 &&
      index.key.clientId === 1 &&
      Object.keys(partial || {}).length === 1 &&
      Object.keys(partial.clientId || {}).length === 1 &&
      (type === "string" || type === 2)
    );
  });
}

function isUnassigned(value) {
  return (
    value === undefined ||
    value === null ||
    value === ""
  );
}

function isClientIdCollision(error) {
  return (
    error?.code === 11000 &&
    (
      error.keyPattern?.clientId === 1 ||
      Object.prototype.hasOwnProperty.call(
        error.keyValue || {},
        "clientId"
      )
    )
  );
}

async function backfillClientIds(
  collection,
  { apply = false, generateId = generateClientId } = {}
) {
  if (!hasRequiredClientIdIndex(await collection.indexes())) {
    throw new BackfillSafetyError(
      "The required unique client ID index is missing or incompatible. No updates performed."
    );
  }

  const clients = await collection.find(
    { role: "client" },
    { projection: { _id: 1, clientId: 1 } }
  ).toArray();

  const eligible = clients.filter(
    client => isUnassigned(client.clientId)
  );

  const invalidExisting = clients.filter(client =>
    !isUnassigned(client.clientId) &&
    !isValidClientId(client.clientId)
  ).length;

  const summary = {
    mode: apply ? "apply" : "dry-run",
    totalClients: clients.length,
    eligible: eligible.length,
    existingValid:
      clients.length - eligible.length - invalidExisting,
    invalidExisting,
    assigned: 0,
    skipped: 0
  };

  if (!apply) return summary;

  if (invalidExisting > 0) {
    throw new BackfillSafetyError(
      "Invalid existing client IDs require review before applying the backfill."
    );
  }

  for (const client of eligible) {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const clientId = generateId();

      if (!isValidClientId(clientId)) {
        throw new BackfillSafetyError(
          "Generated client ID failed validation."
        );
      }

      try {
        const result = await collection.updateOne(
          {
            _id: client._id,
            role: "client",
            $expr: {
              $in: [
                { $ifNull: ["$clientId", null] },
                [null, ""]
              ]
            }
          },
          { $set: { clientId } },
          { writeConcern: { w: "majority" } }
        );

        if (
          result.acknowledged !== true ||
          (result.matchedCount !== 0 &&
            result.modifiedCount !== 1)
        ) {
          throw new BackfillSafetyError(
            "The client ID update could not be confirmed."
          );
        }

        if (result.matchedCount === 0) {
          summary.skipped++;
        } else {
          summary.assigned++;
        }

        break;

      } catch (error) {
        if (!isClientIdCollision(error)) throw error;

        if (attempt === MAX_ATTEMPTS - 1) {
          throw new BackfillSafetyError(
            "Unable to allocate a unique client ID after five attempts."
          );
        }
      }
    }
  }

  return summary;
}

async function main() {
  const options = parseBackfillArgs(
    process.argv.slice(2)
  );

  require("dotenv").config({ quiet: true });

  if (!process.env.MONGODB_URI) {
    throw new BackfillSafetyError(
      "MONGODB_URI is missing."
    );
  }

  const mongoose = require("mongoose");

  mongoose.set("autoCreate", false);
  mongoose.set("autoIndex", false);

  const User = require("../server/models/User");

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      autoCreate: false,
      autoIndex: false,
      serverSelectionTimeoutMS: 10000
    });

    assertTargetDatabase(
      mongoose.connection.name,
      options.database
    );

    const collection = mongoose.connection.db.collection(
      User.collection.name
    );

    const summary = await backfillClientIds(collection, {
      apply: options.apply
    });

    console.log("Database:", options.database);
    console.log("Unique client ID index: verified");

    console.table(summary);

  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(
      error instanceof BackfillSafetyError
        ? error.message
        : "Backfill stopped due to a database or connection error."
    );

    console.error(
      "If an apply operation was started, run a dry-run before retrying."
    );

    process.exitCode = 1;
  });
}

module.exports = {
  backfillClientIds,
  parseBackfillArgs,
  assertTargetDatabase
};
