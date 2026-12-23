const Match = require("../models/Match");
const Ball = require("../models/Ball");

// @desc Ask questions about a match
// @route POST /api/matches/:id/ask
// @access Public
exports.askMatch = async (req, res) => {
  try {
    const { question } = req.body;

    if (
      !question ||
      typeof question !== "string" ||
      !question.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question",
      });
    }

    if (question.length > 300) {
      return res.status(400).json({
        success: false,
        message: "Question cannot exceed 300 characters",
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

    const inningsNumber = match.currentInnings;

    const inningsData = match.innings.find(
      (item) => item.inningsNumber === inningsNumber
    );

    if (!inningsData) {
      return res.status(200).json({
        answer: "No innings data is available for this match yet.",
      });
    }

    const normalizedQuestion = question.toLowerCase();

    let answer;

    // Top scorer
    if (
      normalizedQuestion.includes("top scorer") ||
      normalizedQuestion.includes("most runs") ||
      normalizedQuestion.includes("highest scorer")
    ) {
      const topScorer = await Ball.aggregate([
        {
          $match: {
            matchId: match._id,
            innings: inningsNumber,
          },
        },
        {
          $group: {
            _id: "$batsman",
            runs: { $sum: "$batsmanRuns" },
          },
        },
        {
          $sort: { runs: -1 },
        },
        {
          $limit: 1,
        },
      ]);

      if (!topScorer.length || !topScorer[0]._id) {
        answer = "No batting statistics are available yet.";
      } else {
        answer = `${topScorer[0]._id} is the top scorer with ${topScorer[0].runs} runs.`;
      }
    }

    // Current score
    else if (
      normalizedQuestion.includes("current score") ||
      normalizedQuestion.includes("score") ||
      normalizedQuestion.includes("team total")
    ) {
      answer = `${inningsData.battingTeam} have scored ${inningsData.runs}/${inningsData.wickets} in ${Math.floor(
        inningsData.legalBalls / 6
      )}.${inningsData.legalBalls % 6} overs.`;
    }

    // Wickets
    else if (normalizedQuestion.includes("wicket")) {
      answer = `${inningsData.battingTeam} have lost ${inningsData.wickets} wickets.`;
    }

    // Total runs
    else if (
      normalizedQuestion.includes("how many runs") ||
      normalizedQuestion.includes("total runs")
    ) {
      answer = `${inningsData.battingTeam} have scored ${inningsData.runs} runs.`;
    }

    // Overs
    else if (normalizedQuestion.includes("over")) {
      answer = `${inningsData.battingTeam} have completed ${Math.floor(
        inningsData.legalBalls / 6
      )}.${inningsData.legalBalls % 6} overs.`;
    }

    // Unknown question
    else {
      answer =
        "I cannot answer this question using the currently available match data.";
    }

    return res.status(200).json({
      answer,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};