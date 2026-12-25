const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { openOver, withRates } = require("../utils/rules");

const present = (m) => ({
  ...m,
  id: m.matchId,
  innings: m.innings.map(withRates),
  predictionWindow: openOver(m),
});

// @desc Get all matches
// @route GET /api/matches
// @access Public
exports.getMatches = async (req, res) => {
  try {
    const matches = await Match.find()
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: matches.length,
      matches: matches.map(present),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc Get match details
// @route GET /api/matches/:id
// @access Public
exports.getMatchById = async (req, res) => {
  try {
    const match = await Match.findOne({
      matchId: req.params.id,
    }).lean();

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    return res.status(200).json({
      success: true,
      match: present(match),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc Get all balls after a sequence number
// @route GET /api/matches/:id/balls?since=10
// @access Public
exports.getMatchBalls = async (req, res) => {
  try {
    const { id } = req.params;

    const since = Number(req.query.since ?? 0);

    if (!Number.isSafeInteger(since) || since < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid sequence number",
      });
    }

    const match = await Match.findOne({
      matchId: id,
    }).select("_id lastBallSeq");

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    const balls = await Ball.find({
      matchId: match._id,
      seq: { $gt: since },
    })
      .sort({ seq: 1 })
      .select("-scoreboard")
      .lean();

    return res.status(200).json({
      balls,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc Manually generate one delivery for the demo match
// @route POST /api/matches/:id/simulate
// @access Admin
exports.simulateMatch = async (req, res) => {
  try {
    if (req.params.id !== "demo") {
      return res.status(400).json({ success: false, message: "Only the demo match can be simulated" });
    }

    const { simulateBall } = require("../services/simulatorservice");
    const ball = await simulateBall();
    if (!ball) {
      return res.status(503).json({ success: false, message: "Demo simulator is temporarily unavailable" });
    }

    return res.status(200).json({ success: true, ball });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
};
