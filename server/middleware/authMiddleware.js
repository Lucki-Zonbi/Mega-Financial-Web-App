const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { isValidClientId } = require("../utils/clientIdUtils");

async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (
      typeof authHeader !== "string" ||
      !/^Bearer [^\s]+$/.test(authHeader)
    ) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Please log in first."
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (
      decoded === null ||
      typeof decoded !== "object" ||
      Array.isArray(decoded) ||
      typeof decoded.id !== "string" ||
      !/^[0-9a-fA-F]{24}$/.test(decoded.id)
    ) {
      return res.status(401).json({
        success: false,
        message: "Session expired or invalid. Please log in again."
      });
    }

    const user =
      await User
        .findById(
          decoded.id
        )
        .select(
          "-passwordHash +sessionVersion"
        );

    if (!user) {
      return res.status(401).json({
        success:
          false,

        message:
          "User account no longer exists."
      });
    }

    if (user.role === "client") {
      if (user.isLoginBlocked === true) {
        return res.status(401).json({
          success: false,
          code: "CLIENT_LOGIN_BLOCKED",
          message:
            "Your account access has been restricted. Please contact Mega Financial for assistance."
        });
      }

      const currentSessionVersion =
        user.sessionVersion === undefined
          ? 0
          : user.sessionVersion;

      const tokenSessionVersion =
        decoded.sessionVersion === undefined
          ? 0
          : decoded.sessionVersion;

      if (
        !Number.isSafeInteger(currentSessionVersion) ||
        currentSessionVersion < 0 ||
        !Number.isSafeInteger(tokenSessionVersion) ||
        tokenSessionVersion < 0 ||
        tokenSessionVersion !== currentSessionVersion
      ) {
        return res.status(401).json({
          success: false,
          code: "CLIENT_SESSION_REVOKED",
          message:
            "Your session is no longer valid. Please log in again."
        });
      }
    }

    if (
      user.passwordChangedAt &&
      decoded.iat
    ) {
      const passwordChangedAtSeconds =
        Math.floor(
          user
            .passwordChangedAt
            .getTime() /
            1000
        );

      if (
        decoded.iat <
        passwordChangedAtSeconds
      ) {
        return res.status(401).json({
          success:
            false,

          message:
            "Session expired after a password change. Please log in again."
        });
      }
    }

    req.user = {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      twoFactorEnabled: user.twoFactorEnabled
    };

    if (user.role === "client") {
      req.user.clientId = isValidClientId(user.clientId)
        ? user.clientId
        : null;
    }

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Session expired or invalid. Please log in again."
    });
  }
}

module.exports = protect;
