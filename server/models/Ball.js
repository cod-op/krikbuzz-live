const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      required: true,
      index: true,
    },

    seq: {
      type: Number,
      required: true,
      min: 1,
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

    ballInOver: {
      type: Number,
      required: true,
      min: 1,
    },

    batsman: {
      type: String,
      default: "",
    },

    bowler: {
      type: String,
      default: "",
    },

    runs: {
      type: Number,
      default: 0,
      min: 0,
    },

    batsmanRuns: {
      type: Number,
      default: 0,
      min: 0,
    },

    extras: {
      type: Number,
      default: 0,
      min: 0,
    },

    extraType: {
      type: String,
      enum: ["none", "wide", "no-ball", "bye", "leg-bye", "penalty"],
      default: "none",
    },

    isLegal: {
      type: Boolean,
      default: true,
    },

    isWicket: {
      type: Boolean,
      default: false,
    },

    wicketType: {
      type: String,
      enum: [
        "bowled",
        "caught",
        "run-out",
        "lbw",
        "stumped",
        "hit-wicket",
        "obstructing-field",
        "retired-out",
        "other",
        null,
      ],
      default: null,
    },

    dismissedPlayer: {
      type: String,
      default: null,
    },

    totalScore: {
      type: Number,
      required: true,
      min: 0,
    },

    commentary: {
      type: String,
      default: "",
      maxlength: 500,
    },

    commentaryStatus: {
      type: String,
      enum: ["pending", "completed", "failed"],
      default: "pending",
    },

    scoreboard: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    playedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Each match must have a unique sequence number.
ballSchema.index(
  { matchId: 1, seq: 1 },
  { unique: true }
);

// Efficient ball-by-ball retrieval.
ballSchema.index({
  matchId: 1,
  innings: 1,
  over: 1,
  ballInOver: 1,
});

const Ball = mongoose.model("Ball", ballSchema);

module.exports = Ball;