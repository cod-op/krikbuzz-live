const express = require("express");
const router = express.Router();
const {
  getMatches,
  getMatchById,
  getMatchBalls,
  simulateMatch,
} = require("../controllers/matchcontroller");
const { protect } = require("../middleware/authmiddleware");
const { adminOnly } = require("../middleware/adminmiddleware");

router.get("/", getMatches);
router.get("/:id/balls", getMatchBalls);
router.post("/:id/simulate", protect, adminOnly, simulateMatch);
router.get("/:id", getMatchById);

module.exports = router;
