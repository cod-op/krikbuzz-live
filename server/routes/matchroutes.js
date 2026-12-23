const express = require("express");
const router = express.Router();

const {
  getMatches,
  getMatchById,
  getMatchBalls,
} = require("../controllers/matchcontroller");

const { protect } = require("../middleware/authmiddleware");
const { adminOnly } = require("../middleware/adminmiddleware");

// Public routes
router.get("/", getMatches);
router.get("/:id/balls", getMatchBalls);
router.get("/:id", getMatchById);

// Admin-only route
// Enable after implementing simulateMatch in match.controller.js
// router.post("/:id/simulate", protect, adminOnly, simulateMatch);

module.exports = router;