const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      required: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    innings: {
      type: Number,
      required: true,
      min: 1,
      max: 4,
    },

    over: {
      type: Number,
      required: true,
      min: 0,
    },

    bucket: {
      type: String,
      enum: ["0-5", "6-10", "11+"],
      required: true,
    },

    actualBucket: {
      type: String,
      enum: ["0-5", "6-10", "11+", null],
      default: null,
    },

    points: {
      type: Number,
      default: 0,
      enum: [0, 3, 10],
    },

    status: {
      type: String,
      enum: ["pending", "locked", "scored"],
      default: "pending",
    },

    predictedAt: {
      type: Date,
      default: Date.now,
    },

    scoredAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate predictions by the same fan.
predictionSchema.index(
  {
    matchId: 1,
    userId: 1,
    innings: 1,
    over: 1,
  },
  {
    unique: true,
  }
);

// Leaderboard queries.
predictionSchema.index({
  matchId: 1,
  userId: 1,
  points: -1,
});

const Prediction = mongoose.model(
  "Prediction",
  predictionSchema
);

module.exports = Prediction;