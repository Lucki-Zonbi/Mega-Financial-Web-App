
const { test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

require("dotenv").config({ quiet: true });

const User = require("../models/User");
const TaxIntake = require("../models/TaxIntake");
const intakeRoutes = require("../routes/intakeRoutes");

const {
  decryptIntakeValue
} = require("../utils/intakeEncryptionUtils");

test("Sprint 2S encrypted intake persistence", async () => {
  let server;
  let developmentDatabaseConfirmed = false;

  const clientId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  const testRun = crypto.randomUUID();

  const originalEnvironment = {
    JWT_SECRET: process.env.JWT_SECRET,
    INTAKE_ENCRYPTION_ACTIVE_KEY_ID:
      process.env.INTAKE_ENCRYPTION_ACTIVE_KEY_ID,
    INTAKE_ENCRYPTION_KEYS:
      process.env.INTAKE_ENCRYPTION_KEYS
  };

  const taxYear = 2026;

  // Historically public SSN validation fixtures.
  // Never associate these with actual client accounts.
  const initialSsn = "078051120";
  const replacementSsn = "219099999";

  const initialId = "TEST-ID-0001";
  const replacementId = "TEST-ID-0002";

  const context = {
    clientId: String(clientId),
    taxYear
  };

  try {
    assert.ok(
      process.env.MONGODB_URI,
      "Development MongoDB URI is missing."
    );

    await mongoose.connect(
      process.env.MONGODB_URI
    );

    assert.equal(
      mongoose.connection.name,
      "mega_financial_dev",
      "Testing is permitted only in mega_financial_dev."
    );

    developmentDatabaseConfirmed = true;

    process.env.JWT_SECRET =
      crypto.randomBytes(32).toString("hex");

    process.env.INTAKE_ENCRYPTION_ACTIVE_KEY_ID =
      "integration-test";

    process.env.INTAKE_ENCRYPTION_KEYS =
      JSON.stringify({
        "integration-test":
          crypto.randomBytes(32).toString("base64")
      });

    await User.create([
      {
        _id: clientId,
        fullName: "Integration Test Client",
        email: `client-${testRun}@example.invalid`,
        phone: "555-0100",
        passwordHash:
          crypto.randomBytes(32).toString("hex"),
        role: "client",
        isEmailVerified: true
      },
      {
        _id: adminId,
        fullName: "Integration Test Administrator",
        email: `admin-${testRun}@example.invalid`,
        phone: "555-0101",
        passwordHash:
          crypto.randomBytes(32).toString("hex"),
        role: "general_admin",
        isEmailVerified: true
      }
    ]);

    const clientToken = jwt.sign(
      { id: String(clientId) },
      process.env.JWT_SECRET,
      { expiresIn: "10m" }
    );

    const adminToken = jwt.sign(
      { id: String(adminId) },
      process.env.JWT_SECRET,
      { expiresIn: "10m" }
    );

    const app = express();

    app.use(express.json({ limit: "100kb" }));
    app.use("/api/intake", intakeRoutes);

    await new Promise((resolve, reject) => {
      server = app.listen(
        0,
        "127.0.0.1",
        resolve
      );

      server.once("error", reject);
    });

    const baseUrl =
      `http://127.0.0.1:${server.address().port}/api/intake`;

    async function request(
      method,
      path,
      payload,
      token = clientToken
    ) {
      const headers = {
        "Content-Type": "application/json"
      };

      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(
        baseUrl + path,
        {
          method,
          headers,
          body: payload === undefined
            ? undefined
            : JSON.stringify(payload)
        }
      );

      return {
        status: response.status,
        headers: response.headers,
        body: await response.json()
      };
    }

    async function readStoredIntake() {
      return TaxIntake.collection.findOne({
        user: clientId,
        taxYear
      });
    }

    function expectStatus(result, expected, label) {
      assert.ok(
        result.status === expected,
        `${label}: expected HTTP ${expected}, received ${result.status}`
      );
    }

    function verifySafeResponse(result) {
      const serialized =
        JSON.stringify(result.body);

      const forbidden = [
        initialSsn,
        replacementSsn,
        initialId,
        replacementId,
        "encryptedSsn",
        "encryptedIdentificationNumber",
        "ciphertext",
        "authTag"
      ];

      for (const value of forbidden) {
        assert.ok(
          !serialized.includes(value),
          "Sensitive identifier or envelope exposed."
        );
      }

      assert.ok(
        result.headers
          .get("cache-control")
          ?.includes("no-store"),
        "Private response cache protection missing."
      );
    }

    const basePayload = {
      taxYear,

      clientInformation: {
        firstName: "Integration",
        lastName: "Test",
        email: `client-${testRun}@example.invalid`,
        phone: "555-0100",
        filingStatus: "Single"
      },

      mailingAddress: {
        addressLine1: "100 Example Street",
        addressLine2: "",
        city: "Example City",
        state: "MI",
        zipCode: "01234"
      },

      employmentTypes: ["W-2 Employee"],
      incomeSources: ["W-2 Income"],
      familyInformation: [],
      businessInformation: [],
      servicesNeeded: ["Individual Tax Filing"],
      additionalNotes: "Automated integration test."
    };

    const preserveIdentity = {
      identificationType: "state_id",
      issuingState: "MI",
      replaceIdentificationNumber: false,
      replaceSsn: false
    };

    // TEST 1: Initial encrypted persistence.
    const initial = await request(
      "POST",
      "/",
      {
        ...basePayload,
        identityInformation: {
          ...preserveIdentity,
          replaceIdentificationNumber: true,
          replaceSsn: true,
          identificationNumber: initialId,
          ssn: initialSsn
        }
      }
    );

    expectStatus(initial, 200, "Initial submission");
    verifySafeResponse(initial);

    const firstRecord = await readStoredIntake();

    assert.ok(firstRecord);
    assert.equal(
      firstRecord.mailingAddress.zipCode,
      "01234"
    );

    const firstIdentity =
      firstRecord.identityInformation;

    assert.ok(
      !Object.hasOwn(firstIdentity, "ssn")
    );

    assert.ok(
      !Object.hasOwn(
        firstIdentity,
        "identificationNumber"
      )
    );

    assert.ok(
      decryptIntakeValue(
        firstIdentity.encryptedSsn,
        { ...context, field: "ssn" }
      ) === initialSsn,
      "Stored SSN could not be authenticated."
    );

    assert.ok(
      decryptIntakeValue(
        firstIdentity.encryptedIdentificationNumber,
        {
          ...context,
          field: "identificationNumber"
        }
      ) === initialId,
      "Stored identification could not be authenticated."
    );

    console.log("PASS 1: Initial encrypted persistence");

    // TEST 2: Safe retrieval.
    const retrieved = await request(
      "GET",
      `/me?taxYear=${taxYear}`
    );

    expectStatus(retrieved, 200, "Safe retrieval");
    verifySafeResponse(retrieved);

    assert.equal(
      retrieved.body.intake.mailingAddress.zipCode,
      "01234"
    );

    console.log("PASS 2: Safe retrieval");

    // TEST 3: Ordinary update preserves identifiers.
    const ordinaryUpdate = await request(
      "POST",
      "/",
      {
        ...basePayload,
        additionalNotes: "Ordinary update.",
        identityInformation: preserveIdentity
      }
    );

    expectStatus(
      ordinaryUpdate,
      200,
      "Ordinary update"
    );

    verifySafeResponse(ordinaryUpdate);

    const secondRecord = await readStoredIntake();

    assert.ok(
      JSON.stringify(secondRecord.identityInformation) ===
      JSON.stringify(firstIdentity),
      "Ordinary update changed encrypted identifiers."
    );

    console.log("PASS 3: Identifier preservation");

    // TEST 4: Replace identification number only.
    const idUpdate = await request(
      "POST",
      "/",
      {
        ...basePayload,
        identityInformation: {
          ...preserveIdentity,
          replaceIdentificationNumber: true,
          identificationNumber: replacementId
        }
      }
    );

    expectStatus(idUpdate, 200, "ID replacement");
    verifySafeResponse(idUpdate);

    const thirdRecord = await readStoredIntake();

    assert.ok(
      JSON.stringify(
        thirdRecord.identityInformation.encryptedSsn
      ) === JSON.stringify(firstIdentity.encryptedSsn),
      "ID replacement changed the SSN envelope."
    );

    assert.ok(
      decryptIntakeValue(
        thirdRecord.identityInformation
          .encryptedIdentificationNumber,
        {
          ...context,
          field: "identificationNumber"
        }
      ) === replacementId,
      "Replacement identification was not saved."
    );

    console.log("PASS 4: Independent ID replacement");

    // TEST 5: Replace SSN only.
    const ssnUpdate = await request(
      "POST",
      "/",
      {
        ...basePayload,
        identityInformation: {
          ...preserveIdentity,
          replaceSsn: true,
          ssn: replacementSsn
        }
      }
    );

    expectStatus(ssnUpdate, 200, "SSN replacement");
    verifySafeResponse(ssnUpdate);

    const fourthRecord = await readStoredIntake();

    assert.ok(
      JSON.stringify(
        fourthRecord.identityInformation
          .encryptedIdentificationNumber
      ) === JSON.stringify(
        thirdRecord.identityInformation
          .encryptedIdentificationNumber
      ),
      "SSN replacement changed the ID envelope."
    );

    assert.ok(
      decryptIntakeValue(
        fourthRecord.identityInformation.encryptedSsn,
        { ...context, field: "ssn" }
      ) === replacementSsn,
      "Replacement SSN was not saved."
    );

    console.log("PASS 5: Independent SSN replacement");

    // TEST 6: Reject invalid replacement atomically.
    const beforeInvalid = JSON.stringify(
      await readStoredIntake()
    );

    const invalid = await request(
      "POST",
      "/",
      {
        ...basePayload,
        additionalNotes: "Must not be saved.",
        identityInformation: {
          ...preserveIdentity,
          replaceSsn: true,
          ssn: "***-**-1234"
        }
      }
    );

    expectStatus(invalid, 400, "Invalid replacement");
    verifySafeResponse(invalid);

    assert.ok(
      JSON.stringify(await readStoredIntake()) ===
      beforeInvalid,
      "Invalid submission modified the database."
    );

    console.log("PASS 6: Invalid replacement rejected");

    // TEST 7: Reject unauthorized access.
    const unauthenticated = await request(
      "GET",
      "/me",
      undefined,
      null
    );

    expectStatus(
      unauthenticated,
      401,
      "Unauthenticated request"
    );

    const unauthorized = await request(
      "GET",
      "/me",
      undefined,
      adminToken
    );

    expectStatus(
      unauthorized,
      403,
      "Unauthorized role"
    );

    console.log("PASS 7: Authorization enforcement");

    // TEST 8: Reject stale database update.
    const staleRecord = await readStoredIntake();

    const newerTimestamp = new Date(
      staleRecord.updatedAt.getTime() + 1000
    );

    await TaxIntake.collection.updateOne(
      { _id: staleRecord._id, user: clientId },
      { $set: { updatedAt: newerTimestamp } }
    );

    const staleUpdate =
      await TaxIntake.findOneAndUpdate(
        {
          _id: staleRecord._id,
          user: clientId,
          taxYear,
          updatedAt: staleRecord.updatedAt,
          identityInformation:
            staleRecord.identityInformation
        },
        {
          $set: {
            additionalNotes:
              "Stale update must not be saved."
          }
        },
        {
          returnDocument: "after",
          upsert: false,
          runValidators: true
        }
      );

    assert.equal(staleUpdate, null);

    console.log("PASS 8: Stale database update rejected");

  } finally {
    try {
      if (server) {
        await new Promise((resolve, reject) => {
          server.close((error) => {
            if (error) reject(error);
            else resolve();
          });
        });
      }
    } finally {
      try {
        if (developmentDatabaseConfirmed) {
          await TaxIntake.deleteMany({
            user: clientId
          });

          await User.deleteMany({
            _id: { $in: [clientId, adminId] }
          });

          console.log(
            "Temporary integration records removed."
          );
        }
      } finally {
        for (const [key, value] of Object.entries(
          originalEnvironment
        )) {
          if (value === undefined) {
            delete process.env[key];
          } else {
            process.env[key] = value;
          }
        }

        await mongoose.disconnect();
      }
    }
  }
});
