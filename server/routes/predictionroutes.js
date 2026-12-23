const express = require("express");
const router = express.Router();

const {
  createPrediction,
  getLeaderboard,
} = require("../controllers/predictioncontroller");

const { protect } = require("../middleware/authmiddleware");

// Public leaderboard
router.get("/:id/leaderboard", getLeaderboard);

// Authenticated prediction
router.post("/:id/predictions", protect, createPrediction);

module.exports = router;