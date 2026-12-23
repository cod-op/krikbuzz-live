const express = require("express");
const router = express.Router();

const {
  createPrediction,
  getLeaderboard,
} = require("../controllers/prediction.controller");

const { protect } = require("../middleware/auth.middleware");

// Public leaderboard
router.get("/:id/leaderboard", getLeaderboard);

// Authenticated prediction
router.post("/:id/predictions", protect, createPrediction);

module.exports = router;