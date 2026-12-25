const Match = require("../models/Match");
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");
const { broadcastBall, broadcastMessage } = require("../sockets/wsHub");
const { updateScoreboard, scoreCompletedOver } = require("./scoringservice");
const { generateCommentary } = require("./aiservice");
const { openOver, withRates } = require("../utils/rules");
const { isLeader } = require("./bus");
const { summarizeInnings } = require("./summaryservice");
const { notifyWicket } = require("./pushservice");
let wasLeader = false;

const MATCH_ID = "demo";
const INTERVAL = 2500; // safely under the 3 s requirement
const MAX_LEGAL_BALLS = 120;
let simulatorTimer = null;
let isProcessing = false;

const lineups = {
  India: [
    "Rohit Sharma", "Virat Kohli", "Shubman Gill", "Suryakumar Yadav",
    "KL Rahul", "Hardik Pandya", "Ravindra Jadeja", "Axar Patel",
    "Jasprit Bumrah", "Mohammed Siraj", "Kuldeep Yadav",
  ],
  Australia: [
    "David Warner", "Travis Head", "Mitchell Marsh", "Steve Smith",
    "Marnus Labuschagne", "Glenn Maxwell", "Alex Carey", "Pat Cummins",
    "Mitchell Starc", "Adam Zampa", "Josh Hazlewood",
  ],
};

const bowlingLineups = {
  India: ["Jasprit Bumrah", "Mohammed Siraj", "Ravindra Jadeja", "Hardik Pandya"],
  Australia: ["Pat Cummins", "Mitchell Starc", "Adam Zampa", "Josh Hazlewood"],
};

const randomItem = (items) => items[Math.floor(Math.random() * items.length)];
const lineupFor = (team) => lineups[team] || lineups.India;

const generateBallData = () => {
  const random = Math.random();

  if (random < 0.06) {
    return { runs: 1, batsmanRuns: 0, extras: 1, extraType: "wide", isLegal: false, isWicket: false, wicketType: null, dismissedPlayer: null, strikeRuns: 0 };
  }

  if (random < 0.09) {
    const batsmanRuns = randomItem([0, 1, 2, 4, 6]);
    return { runs: batsmanRuns + 1, batsmanRuns, extras: 1, extraType: "no-ball", isLegal: false, isWicket: false, wicketType: null, dismissedPlayer: null, strikeRuns: batsmanRuns % 4 === 0 ? 0 : batsmanRuns };
  }

  if (random < 0.12) {
    const runs = randomItem([1, 2, 3]);
    return { runs, batsmanRuns: 0, extras: runs, extraType: "bye", isLegal: true, isWicket: false, wicketType: null, dismissedPlayer: null, strikeRuns: runs };
  }

  if (random < 0.14) {
    const runs = randomItem([1, 2, 3]);
    return { runs, batsmanRuns: 0, extras: runs, extraType: "leg-bye", isLegal: true, isWicket: false, wicketType: null, dismissedPlayer: null, strikeRuns: runs };
  }

  if (random < 0.20) {
    return { runs: 0, batsmanRuns: 0, extras: 0, extraType: "none", isLegal: true, isWicket: true, wicketType: "bowled", dismissedPlayer: null, strikeRuns: 0 };
  }

  const batsmanRuns = randomItem([0, 1, 2, 3, 4, 6]);
  return {
    runs: batsmanRuns,
    batsmanRuns,
    extras: 0,
    extraType: "none",
    isLegal: true,
    isWicket: false,
    wicketType: null,
    dismissedPlayer: null,
    strikeRuns: batsmanRuns === 4 || batsmanRuns === 6 ? 0 : batsmanRuns,
  };
};

const createInnings = (inningsNumber, battingTeam, bowlingTeam) => {
  const lineup = lineupFor(battingTeam);
  return {
    inningsNumber,
    battingTeam,
    bowlingTeam,
    striker: lineup[0],
    nonStriker: lineup[1],
    currentBowler: "",
    bowlerOver: -1,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: 0,
    status: "live",
  };
};

exports.initializeDemoMatch = async () => {
  let match = await Match.findOne({ matchId: MATCH_ID });
  if (!match) {
    match = await Match.create({
      matchId: MATCH_ID,
      title: "Krikbuzz Live Demo Match",
      format: "T20",
      teamA: { name: "India", shortName: "IND" },
      teamB: { name: "Australia", shortName: "AUS" },
      innings: [createInnings(1, "India", "Australia")],
      currentInnings: 1,
      status: "live",
      matchType: "demo",
      venue: "Krikbuzz Demo Stadium",
      startedAt: new Date(),
    }).catch((e) => {
      if (e.code !== 11000) throw e; // another instance created it first
      return Match.findOne({ matchId: MATCH_ID });
    });
  } else {
    if (match.status !== "live") {
      const nextInnings = (match.currentInnings || 0) + 1;
      const battingTeam = nextInnings % 2 === 1 ? "India" : "Australia";
      const bowlingTeam = nextInnings % 2 === 1 ? "Australia" : "India";
      match.innings.push(createInnings(nextInnings, battingTeam, bowlingTeam));
      match.currentInnings = nextInnings;
      match.status = "live";
      match.completedAt = null;
    }

    const currentInnings = match.innings.find(
      (item) => item.inningsNumber === match.currentInnings
    );
    if (currentInnings && (!currentInnings.striker || !currentInnings.nonStriker)) {
      const lineup = lineupFor(currentInnings.battingTeam);
      currentInnings.striker = currentInnings.striker || lineup[0];
      currentInnings.nonStriker = currentInnings.nonStriker || lineup[1];
      await match.save();
    } else if (match.isModified()) {
      await match.save();
    }
  }

  // The latest ball carries the true score: repair the match after a crash.
  const latest = await Ball.findOne({ matchId: match._id }).sort({ seq: -1 }).lean();
  if (latest && (await isLeader())) {
    const snap = latest.scoreboard?.innings?.find((i) => i.inningsNumber === latest.innings);
    if (snap && latest.innings === match.currentInnings) await updateScoreboard(match._id, snap);
    if (match.lastBallSeq < latest.seq) {
      await Match.updateOne({ _id: match._id }, { $set: { lastBallSeq: latest.seq } });
    }
  }
  return match;
};

const startNextInnings = async (match, inningsData) => {
  inningsData.status = "completed";
  const nextInningsNumber = match.currentInnings + 1;
  const battingTeam = nextInningsNumber % 2 === 1 ? "India" : "Australia";
  const bowlingTeam = nextInningsNumber % 2 === 1 ? "Australia" : "India";
  match.innings.push(createInnings(nextInningsNumber, battingTeam, bowlingTeam));
  match.currentInnings = nextInningsNumber;
  match.status = "live";
  match.completedAt = null;
  await match.save();

  broadcastMessage(MATCH_ID, {
    type: "inningsStarted",
    matchId: MATCH_ID,
    innings: nextInningsNumber,
    battingTeam,
    bowlingTeam,
    message: "A new demo innings has started.",
  });
};

const performSimulation = async () => {
  let match = await Match.findOne({ matchId: MATCH_ID });
  if (!match) throw new Error("Demo match not found");
  if (match.status !== "live") return null;

  let inningsData = match.innings.find((item) => item.inningsNumber === match.currentInnings);
  if (!inningsData) throw new Error("Current innings not found");

  if (inningsData.wickets >= 10 || inningsData.legalBalls >= MAX_LEGAL_BALLS) {
    await startNextInnings(match, inningsData);
    match = await Match.findOne({ matchId: MATCH_ID });
    inningsData = match.innings.find((item) => item.inningsNumber === match.currentInnings);
  }

  const innings = match.currentInnings;
  const over = Math.floor(inningsData.legalBalls / 6);
  const ballInOver = (inningsData.legalBalls % 6) + 1;

  if (ballInOver === 1) {
    const activeOverKey = `${innings}:${over}`;
    await Match.updateOne({ _id: match._id }, { $set: { activeOverKey } });
    await Prediction.updateMany(
      { matchId: match._id, innings, over, status: "pending" },
      { $set: { status: "locked" } }
    );
  }

  const lineup = lineupFor(inningsData.battingTeam);
  const batsman = inningsData.striker || lineup[0];
  const bowlers = bowlingLineups[inningsData.bowlingTeam] || bowlingLineups.Australia;
  const availableBowlers = bowlers.filter(
    (candidate) => candidate !== inningsData.currentBowler
  );
  const bowler = inningsData.bowlerOver === over && inningsData.currentBowler
    ? inningsData.currentBowler
    : randomItem(availableBowlers.length ? availableBowlers : bowlers);
  const { strikeRuns, ...delivery } = generateBallData();
  if (delivery.isWicket) delivery.dismissedPlayer = batsman;

  let striker = batsman;
  let nonStriker = inningsData.nonStriker || lineup[1];
  const nextWickets = inningsData.wickets + (delivery.isWicket ? 1 : 0);

  if (delivery.isWicket) {
    striker = lineup[nextWickets + 1] || "";
  } else if (strikeRuns % 2 === 1) {
    [striker, nonStriker] = [nonStriker, striker];
  }

  const completesOver = delivery.isLegal && ballInOver === 6;
  if (completesOver) [striker, nonStriker] = [nonStriker, striker];
  const currentBowler = bowler;

  const updatedMatch = await Match.findOneAndUpdate(
    { _id: match._id, status: "live" },
    { $inc: { lastBallSeq: 1 } },
    { returnDocument: "after" }
  );
  if (!updatedMatch) throw new Error("Unable to allocate ball sequence");

  const seq = updatedMatch.lastBallSeq;
  const nextInnings = {
    ...inningsData.toObject(),
    runs: inningsData.runs + delivery.runs,
    wickets: nextWickets,
    legalBalls: inningsData.legalBalls + (delivery.isLegal ? 1 : 0),
    extras: inningsData.extras + delivery.extras,
    striker,
    nonStriker,
    currentBowler,
    bowlerOver: over,
  };
  const activeOverKey = `${innings}:${over}`;
  // Only the current innings, so payloads do not grow as the demo loops.
  const scoreboard = {
    currentInnings: innings,
    innings: [withRates(nextInnings)],
    lastBallSeq: seq,
    activeOverKey,
    predictionWindow: openOver({ currentInnings: innings, activeOverKey }),
  };

  let ball;
  try {
    // Ball and score snapshot are saved in one atomic document.
    ball = await Ball.create({
      matchId: match._id, seq, innings, over, ballInOver, batsman, bowler,
      ...delivery, totalScore: delivery.runs, commentary: "", commentaryStatus: "pending", scoreboard,
    });
  } catch (error) {
    await Match.updateOne({ _id: match._id, lastBallSeq: seq }, { $inc: { lastBallSeq: -1 } });
    throw error;
  }
  await updateScoreboard(match._id, nextInnings);

  const ballPayload = ball.toObject();
  delete ballPayload.scoreboard;
  const payload = { type: "ball", seq, ball: ballPayload, scoreboard };

  broadcastBall(MATCH_ID, payload);
  if (delivery.isWicket) {
    void notifyWicket(ball, nextInnings).catch((e) => console.error("Push failed:", e.message));
  }

  void generateCommentary(payload)
    .then(async (commentary) => {
      await Ball.updateOne(
        { _id: ball._id },
        { $set: { commentary, commentaryStatus: "completed" } }
      );
      broadcastMessage(MATCH_ID, { type: "commentary", seq: ball.seq, commentary });
    })
    .catch(async (error) => {
      console.error("Commentary update failed:", error.message);
      try {
        await Ball.updateOne(
          { _id: ball._id },
          { $set: { commentaryStatus: "failed" } }
        );
      } catch (persistError) {
        console.error("Commentary status update failed:", persistError.message);
      }
    });

  const inningsOver = nextInnings.wickets >= 10 || nextInnings.legalBalls >= MAX_LEGAL_BALLS;
  if (inningsOver) {
    void summarizeInnings(match._id, withRates(nextInnings))
      .then((summary) => broadcastMessage(MATCH_ID, { type: "inningsSummary", innings, ...summary }))
      .catch((e) => console.error("Summary failed:", e.message));
  }
  if (completesOver || inningsOver) {
    const result = await scoreCompletedOver(match._id, innings, over, inningsOver);
    broadcastMessage(MATCH_ID, { type: "overCompleted", innings, over, ...result });
  }

  return payload;
};

exports.simulateBall = async () => {
  if (isProcessing) {
    const error = new Error("A delivery is already being processed");
    error.statusCode = 409;
    throw error;
  }
  isProcessing = true;
  try {
    if (!(await isLeader())) {
      wasLeader = false;
      const error = new Error("Another instance is running the simulator");
      error.statusCode = 409;
      throw error;
    }
    if (!wasLeader) {
      await exports.initializeDemoMatch(); // repair state on takeover
      wasLeader = true;
    }
    return await performSimulation();
  } finally {
    isProcessing = false;
  }
};

exports.startSimulator = async () => {
  if (simulatorTimer) return;
  await exports.initializeDemoMatch();
  console.log("Krikbuzz Demo Simulator Started");

  const run = async () => {
    try {
      const ball = await exports.simulateBall();
      if (ball) console.log(`Ball generated: ${ball.seq} | ${ball.ball.over}.${ball.ball.ballInOver}`);
    } catch (error) {
      if (error.statusCode !== 409) {
        console.error("Simulator Error:", error.message);
        await exports.initializeDemoMatch().catch(() => {});
      }
    }
  };

  await run();
  simulatorTimer = setInterval(run, INTERVAL);
};

exports.stopSimulator = () => {
  if (simulatorTimer) clearInterval(simulatorTimer);
  simulatorTimer = null;
  console.log("Krikbuzz Simulator Stopped");
};
