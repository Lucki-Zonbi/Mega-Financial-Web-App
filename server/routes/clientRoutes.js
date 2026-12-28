const express = require("express");
const protect = require("../middleware/authMiddleware");

const {
  requireClient
} = require("../middleware/roleAuthorizationMiddleware");

const router = express.Router();

router.get("/me", protect, requireClient, (req, res) => {
    res.setHeader("Cache-Control", "private, no-store, max-age=0");
  res.status(200).json({
    success: true,
    message: "Protected client profile route accessed successfully.",
    user: req.user
  });
});

module.exports = router;
