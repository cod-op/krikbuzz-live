const mongoose = require("mongoose");

const inningsSchema = new mongoose.Schema(
  {
    inningsNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    battingTeam: {
      type: String,
      required: true,
      trim: true,
    },

    bowlingTeam: {
      type: String,
      required: true,
      trim: true,
    },

    striker: {
      type: String,
      default: "",
      trim: true,
    },

    nonStriker: {
      type: String,
      default: "",
      trim: true,
    },

    currentBowler: {
      type: String,
      default: "",
      trim: true,
    },

    bowlerOver: {
      type: Number,
      default: -1,
      min: -1,
    },

    runs: {
      type: Number,
      default: 0,
      min: 0,
    },

    wickets: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },

    legalBalls: {
      type: Number,
      default: 0,
      min: 0,
    },

    extras: {
      type: Number,
      default: 0,
      min: 0,
    },

    summary: { type: mongoose.Schema.Types.Mixed, default: undefined },

    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming",
    },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    format: {
      type: String,
      enum: ["T20", "ODI", "TEST"],
      default: "T20",
    },

    teamA: {
      name: {
        type: String,
        required: true,
      },
      shortName: {
        type: String,
        required: true,
      },
      logo: {
        type: String,
        default: "",
      },
    },

    teamB: {
      name: {
        type: String,
        required: true,
      },
      shortName: {
        type: String,
        required: true,
      },
      logo: {
        type: String,
        default: "",
      },
    },

    innings: {
      type: [inningsSchema],
      default: [],
    },

    currentInnings: {
      type: Number,
      default: 1,
      min: 1,
    },

    status: {
      type: String,
      enum: ["upcoming", "live", "completed", "abandoned"],
      default: "upcoming",
    },

    venue: {
      type: String,
      default: "Demo Cricket Stadium",
    },

    matchType: {
      type: String,
      enum: ["international", "league", "domestic", "demo"],
      default: "demo",
    },

    lastBallSeq: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Identifies the over whose first delivery has started. Kept as one key
    // rather than an ever-growing history array; old overs are checked in Ball.
    activeOverKey: {
      type: String,
      default: null,
    },

    startedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

matchSchema.index({ status: 1, createdAt: -1 });

const Match = mongoose.model("Match", matchSchema);

module.exports = Match;