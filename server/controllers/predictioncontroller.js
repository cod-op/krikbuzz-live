const Match = require("../models/Match");
const Prediction = require("../models/Prediction");
const User = require("../models/User");
const Ball = require("../models/Ball");

const ALLOWED_BUCKETS = ["0-5", "6-10", "11+"];

// @desc Submit prediction
// @route POST /api/matches/:id/predictions
// @access Private
exports.createPrediction = async (req, res) => {
  try {
    const { innings, over, bucket } = req.body;
    const userId = req.user.id;

    if (
      !Number.isInteger(innings) ||
      innings < 1 ||
      !Number.isInteger(over) ||
      over < 0 ||
      !ALLOWED_BUCKETS.includes(bucket)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid prediction data",
      });
    }

    const match = await Match.findOne({
      matchId: req.params.id,
    });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    if (match.status !== "live") {
      return res.status(400).json({
        success: false,
        message: "Predictions are only allowed during a live match",
      });
    }

    const inningsData = match.innings.find(
      (item) => item.inningsNumber === innings
    );

    if (!inningsData || innings !== match.currentInnings) {
      return res.status(400).json({
        success: false,
        message: "Invalid or inactive innings",
      });
    }

    // Validate the requested over and check actual deliveries, not only legal
    // balls. A wide/no-ball starts an over too, even though legalBalls is unchanged.
    const maxOvers = match.format === "T20" ? 20 : match.format === "ODI" ? 50 : Infinity;
    if (over >= maxOvers) {
      return res.status(400).json({ success: false, message: "Invalid over number" });
    }

    const expectedOver = Math.floor(inningsData.legalBalls / 6);
    if (over !== expectedOver) {
      return res.status(400).json({ success: false, message: "Predictions are only accepted for the upcoming over" });
    }

    const overKey = `${innings}:${over}`;
    if (match.activeOverKey === overKey) {
      return res.status(400).json({ success: false, message: "Prediction is locked for this over" });
    }

    const overHasStarted = await Ball.exists({
      matchId: match._id,
      innings,
      over,
    });

    if (overHasStarted) {
      return res.status(400).json({
        success: false,
        message: "Prediction is locked for this over",
      });
    }

    const existingPrediction = await Prediction.findOne({
      matchId: match._id,
      userId,
      innings,
      over,
    });

    if (existingPrediction) {
      return res.status(409).json({
        success: false,
        message: "You have already predicted for this over",
      });
    }

    const prediction = await Prediction.create({
      matchId: match._id,
      userId,
      innings,
      over,
      bucket,
      status: "pending",
    });

    // Close the small race where the first delivery begins between the check
    // above and the insert. If it did, discard this late prediction.
    const [deliveryStartedDuringSubmit, lockMarker] = await Promise.all([
      Ball.exists({ matchId: match._id, innings, over }),
      Match.exists({ _id: match._id, activeOverKey: overKey }),
    ]);
    if (deliveryStartedDuringSubmit || lockMarker) {
      await Prediction.deleteOne({ _id: prediction._id, status: "pending" });
      return res.status(400).json({ success: false, message: "Prediction is locked for this over" });
    }

    return res.status(201).json({
      success: true,
      message: "Prediction submitted successfully",
      prediction,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already predicted for this over",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc Get match leaderboard
// @route GET /api/matches/:id/leaderboard
// @access Public
exports.getLeaderboard = async (req, res) => {
  try {
    const match = await Match.findOne({
      matchId: req.params.id,
    }).select("_id");

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    const leaderboard = await Prediction.aggregate([
      {
        $match: {
          matchId: match._id,
          status: "scored",
        },
      },
      {
        $group: {
          _id: "$userId",
          totalPoints: { $sum: "$points" },
          totalPredictions: { $sum: 1 },
          correctPredictions: {
            $sum: {
              $cond: [{ $eq: ["$points", 10] }, 1, 0],
            },
          },
        },
      },
      {
        $sort: {
          totalPoints: -1,
          correctPredictions: -1,
        },
      },
    ]);

    const userIds = leaderboard.map((item) => item._id);

    const users = await User.find({
      _id: { $in: userIds },
    }).select("name avatar");

    const userMap = new Map(
      users.map((user) => [
        user._id.toString(),
        user,
      ])
    );

    const result = leaderboard.map((item, index) => {
      const user = userMap.get(item._id.toString());

      return {
        rank: index + 1,
        userId: item._id,
        name: user?.name || "Unknown User",
        avatar: user?.avatar || "",
        points: item.totalPoints,
        totalPredictions: item.totalPredictions,
        correctPredictions: item.correctPredictions,
      };
    });

    return res.status(200).json({
      success: true,
      leaderboard: result,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};