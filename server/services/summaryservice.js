const Ball = require("../models/Ball");
const Match = require("../models/Match");
const { writeSummary, buildFacts } = require("./aiservice");

exports.summarizeInnings = async (matchId, innings) => {
  const balls = await Ball.find({ matchId, innings: innings.inningsNumber }).sort({ seq: 1 }).select("-scoreboard").lean();
  const f = buildFacts(innings, balls);
  const best = (map) => Object.entries(map).sort((a, b) => b[1] - a[1])[0];
  const scorer = best(f.runs), bowler = best(f.wickets);
  const highlights = [
    scorer && `${scorer[0]} top-scored with ${scorer[1]} runs.`,
    bowler ? `${bowler[0]} took the most wickets: ${bowler[1]}.` : "No bowler took a wicket.",
    `The innings had ${f.fours} fours and ${f.sixes} sixes.`,
  ].filter(Boolean);
  const total = `${innings.battingTeam} finished on ${innings.runs}/${innings.wickets}.`;
  const summary = { text: await writeSummary(total, highlights), highlights };
  await Match.updateOne(
    { _id: matchId },
    { $set: { "innings.$[inn].summary": summary } },
    { arrayFilters: [{ "inn.inningsNumber": innings.inningsNumber }] }
  );
  return summary;
};
