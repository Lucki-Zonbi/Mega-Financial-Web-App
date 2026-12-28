const mongoose = require("mongoose");
const {
  isValidClientId
} = require("../utils/clientIdUtils");

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      trim: true,
      required: true
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      required: true
    },

    phone: {
      type: String,
      trim: true,
      required: true
    },

    passwordHash: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: ["client", "general_admin", "executive_admin"],
      default: "client"
    },

    clientId: {
      type: String,
      trim: true,
      uppercase: true,
      immutable: true,
      validate: {
        validator: isValidClientId,
        message: "Invalid Mega Financial client ID."
      }
    },

    isArchived: {
      type: Boolean,
      default: false
    },

    archivedAt: {
      type: Date,
      default: null
    },

    archivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    isLoginBlocked: {
      type: Boolean,
      default: false
    },

    loginBlockedAt: {
      type: Date,
      default: null
    },

    loginBlockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    sessionVersion: {
      type: Number,
      default: 0,
      min: 0,
      select: false
    },

               isEmailVerified: {
      type: Boolean,
      default: false
    },

    emailVerificationRequired: {
      type: Boolean,
      default: false
    },

    emailVerifiedAt: {
      type: Date,
      default: null
    },

    emailVerificationTokenHash: {
      type: String,
      default: null,
      select: false
    },

    emailVerificationTokenExpiresAt: {
      type: Date,
      default: null,
      select: false
    },

    emailVerificationRequestedAt: {
      type: Date,
      default: null
    },

    passwordResetTokenHash: {
      type: String,
      default: null,
      select: false
    },

    passwordResetTokenExpiresAt: {
      type: Date,
      default: null,
      select: false
    },

    passwordResetRequestedAt: {
      type: Date,
      default: null
    },

    passwordChangedAt: {
      type: Date,
      default: null
    },

    twoFactorEnabled: {
      type: Boolean,
      default: false
    },

    preferredTwoFactorMethod: {
      type: String,
      enum: ["email", "sms", null],
      default: null
    },

    lastAdminVerificationAt: {
      type: Date,
      default: null
    }
  },

  {
    timestamps: true
  }
);

userSchema.index(
  { clientId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      clientId: { $type: "string" }
    },
    name: "unique_mega_financial_client_id"
  }
);

module.exports = mongoose.model("User", userSchema);
