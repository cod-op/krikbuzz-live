const { GoogleGenerativeAI } = require("@google/generative-ai");

const Chat = require("../models/Chat");
const Match = require("../models/Match");

const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY || ""
);

// @desc Send chat messagenpm run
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

    // Rate limit: maximum 5 messages in 10 seconds.
    const tenSecondsAgo = new Date(Date.now() - 10000);

    const recentMessages = await Chat.countDocuments({
      userId,
      createdAt: { $gte: tenSecondsAgo },
    });

    if (recentMessages >= 5) {
      return res.status(429).json({
        success: false,
        message: "Too many messages. Please wait 10 seconds.",
      });
    }

    // AI moderation
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        success: false,
        message: "AI moderation is currently unavailable",
      });
    }

    let moderation;

    try {
      const model = genAI.getGenerativeModel({
        model: "gemini-2.0-flash",
      });

      const result = await model.generateContent(`
        You are a cricket fan chat moderation system.

        Analyze the following user message.
        Block abusive, hateful, threatening, harassing,
        discriminatory or sexually explicit content.

        Return ONLY valid JSON:
        {
          "allowed": true,
          "reason": ""
        }

        If the message violates the rules:
        {
          "allowed": false,
          "reason": "Short explanation"
        }

        User message: ${JSON.stringify(cleanText)}
      `);

      const responseText = result.response.text()
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      moderation = JSON.parse(responseText);

      if (typeof moderation.allowed !== "boolean") {
        throw new Error("Invalid moderation response");
      }
    } catch (aiError) {
      console.error("Moderation Error:", aiError.message);

      return res.status(503).json({
        success: false,
        message: "Unable to verify message right now. Please try again.",
      });
    }

    if (!moderation.allowed) {
      return res.status(422).json({
        success: false,
        message: "Your message was blocked by AI moderation",
        reason: moderation.reason || "Community guidelines violation",
      });
    }

    const message = await Chat.create({
      matchId: match._id,
      userId,
      username: req.user.name,
      text: cleanText,
      moderationStatus: "approved",
      moderatedByAI: true,
    });

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      chat: message,
    });
  } catch (error) {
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
      messages: messages.reverse(),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};