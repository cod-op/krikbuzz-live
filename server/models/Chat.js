const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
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

    username: {
      type: String,
      required: true,
      trim: true,
    },

    text: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 500,
    },

    moderationStatus: {
      type: String,
      enum: ["pending", "approved", "blocked"],
      default: "pending",
    },

    moderationReason: {
      type: String,
      default: "",
    },

    moderatedByAI: {
      type: Boolean,
      default: false,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Retrieve recent messages for a match.
chatSchema.index({
  matchId: 1,
  createdAt: -1,
});

// Retrieve a user's messages for rate-limit checks.
chatSchema.index({
  userId: 1,
  createdAt: -1,
});

const Chat = mongoose.model("Chat", chatSchema);

module.exports = Chat;