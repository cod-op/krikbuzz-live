const Chat = require("../models/Chat");
const Match = require("../models/Match");
const { moderateMessage } = require("../services/aiservice");
const { broadcastMessage } = require("../sockets/wsHub");

const sendLocks = new Map();

const withUserSendLock = async (userId, operation) => {
  const key = String(userId);
  const previous = sendLocks.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  sendLocks.set(key, current);
  await previous;
  try {
    return await operation();
  } finally {
    release();
    if (sendLocks.get(key) === current) sendLocks.delete(key);
  }
};

const toChatPayload = (message) => ({
  _id: message._id,
  user: {
    _id: message.userId?._id || message.userId,
    name: message.username || message.userId?.name || "Fan",
  },
  text: message.text,
  createdAt: message.createdAt,
});

// @desc Send chat message
// @route POST /api/matches/:id/chat
// @access Private
exports.sendMessage = async (req, res) => {
  try {
    const { text } = req.body;
    const userId = req.user.id;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    const cleanText = text.trim();

    if (cleanText.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 500 characters",
      });
    }

    const match = await Match.findOne({
      matchId: req.params.id,
    }).select("_id");

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found",
      });
    }

    const moderation = await moderateMessage(cleanText);
    if (!moderation.allowed) {
      return res.status(422).json({
        success: false,
        message: "Your message was blocked by AI moderation",
        reason: moderation.reason || "Community guidelines violation",
      });
    }

    const message = await withUserSendLock(userId, async () => {
      const tenSecondsAgo = new Date(Date.now() - 10000);
      const recentMessages = await Chat.countDocuments({
        userId,
        createdAt: { $gte: tenSecondsAgo },
      });

      if (recentMessages >= 5) {
        const error = new Error("Too many messages. Please wait 10 seconds.");
        error.statusCode = 429;
        throw error;
      }

      return Chat.create({
        matchId: match._id,
        userId,
        username: req.user.name,
        text: cleanText,
        moderationStatus: "approved",
        moderatedByAI: moderation.moderatedByAI,
      });
    });

    const chatPayload = toChatPayload(message);

    // Persist first, then fan out the approved message to connected fans.
    broadcastMessage(req.params.id, {
      type: "chat",
      chat: chatPayload,
    });

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      chat: chatPayload,
    });
  } catch (error) {
    if (error.statusCode === 429) {
      return res.status(429).json({ success: false, message: error.message });
    }
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc Get recent chat messages
// @route GET /api/matches/:id/chat
// @access Public
exports.getMessages = async (req, res) => {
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

    const messages = await Chat.find({
      matchId: match._id,
      moderationStatus: "approved",
      isDeleted: false,
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("userId", "name avatar")
      .lean();

    return res.status(200).json({
      success: true,
      messages: messages.reverse().map(toChatPayload),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};