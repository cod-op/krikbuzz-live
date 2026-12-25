const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { withRates } = require("../utils/rules");
const { answerMatchQuestion, buildFacts } = require("../services/aiservice");

exports.askMatch = async (req, res) => {
  try {
    const { question } = req.body;
    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ success: false, message: "Please enter a question" });
    }
    if (question.trim().length > 300) {
      return res.status(400).json({ success: false, message: "Question cannot exceed 300 characters" });
    }

    const match = await Match.findOne({ matchId: req.params.id }).lean();
    if (!match) return res.status(404).json({ success: false, message: "Match not found" });

    const inningsNumber = match.currentInnings;
    const innings = match.innings.find((item) => item.inningsNumber === inningsNumber);
    if (!innings) {
      return res.status(200).json({ answer: "I cannot answer this from the available match data." });
    }

    const balls = await Ball.find({ matchId: match._id, innings: inningsNumber })
      .sort({ seq: 1 })
      .select("-scoreboard")
      .lean();
    const facts = buildFacts(withRates(innings), balls);
    const answer = await answerMatchQuestion(question.trim(), facts);
    return res.status(200).json({ answer });
  } catch (error) {
    console.error("Ask match error:", error);
    return res.status(500).json({ success: false, message: "Unable to answer the question right now" });
  }
};
