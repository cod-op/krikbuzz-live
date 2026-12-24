const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { answerMatchQuestion } = require("../services/aiservice");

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

    const [topScorers, currentInningsTopScorers, topWicketTakers, recentBalls] = await Promise.all([
      Ball.aggregate([
        { $match: { matchId: match._id } },
        { $group: { _id: "$batsman", runs: { $sum: "$batsmanRuns" } } },
        { $sort: { runs: -1 } },
        { $limit: 5 },
      ]),
      Ball.aggregate([
        { $match: { matchId: match._id, innings: inningsNumber } },
        { $group: { _id: "$batsman", runs: { $sum: "$batsmanRuns" } } },
        { $sort: { runs: -1 } },
        { $limit: 5 },
      ]),
      Ball.aggregate([
        {
          $match: {
            matchId: match._id,
            isWicket: true,
            wicketType: { $nin: ["run-out", "retired-out", "obstructing-field"] },
          },
        },
        { $group: { _id: "$bowler", wickets: { $sum: 1 } } },
        { $sort: { wickets: -1 } },
        { $limit: 5 },
      ]),
      Ball.find({ matchId: match._id, innings: inningsNumber })
        .sort({ seq: -1 })
        .limit(12)
        .select("seq over ballInOver batsman bowler runs batsmanRuns extras extraType isWicket wicketType")
        .lean(),
    ]);

    const facts = {
      match: { title: match.title, format: match.format, status: match.status },
      currentInnings: {
        inningsNumber,
        battingTeam: innings.battingTeam,
        bowlingTeam: innings.bowlingTeam,
        runs: innings.runs,
        wickets: innings.wickets,
        legalBalls: innings.legalBalls,
        overs: `${Math.floor(innings.legalBalls / 6)}.${innings.legalBalls % 6}`,
        runRate: innings.legalBalls > 0
          ? Number((innings.runs / (innings.legalBalls / 6)).toFixed(2))
          : 0,
      },
      topScorersAcrossMatch: topScorers,
      topScorersInCurrentInnings: currentInningsTopScorers,
      topWicketTakersAcrossMatch: topWicketTakers,
      recentBalls: recentBalls.reverse(),
      availableDataNote: "The current score and recent deliveries refer to the current innings. Top scorer and wicket-taker aggregates cover all stored innings. If a requested fact is absent, say it cannot be answered from available match data.",
    };

    const answer = await answerMatchQuestion(question.trim(), facts);
    return res.status(200).json({ answer });
  } catch (error) {
    console.error("Ask match error:", error);
    return res.status(500).json({ success: false, message: "Unable to answer the question right now" });
  }
};
