
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");
const {
  broadcastBall,
  broadcastMessage,
} = require("../sockets/wsHub");

const {
  updateScoreboard,
  scoreCompletedOver,
} = require("./scoringservice");

const { generateCommentary } = require("./aiservice");

const MATCH_ID = "demo";
const INTERVAL = 3000;

let simulatorTimer = null;
let isProcessing = false;

const batsmen = [
  "Rohit Sharma",
  "Virat Kohli",
  "Shubman Gill",
  "Suryakumar Yadav",
];

const bowlers = [
  "Jasprit Bumrah",
  "Mohammed Siraj",
  "Ravindra Jadeja",
  "Hardik Pandya",
];

// Generate a simulated delivery
const generateBallData = () => {
  const random = Math.random();

  if (random < 0.08) {
    return {
      runs: 1,
      batsmanRuns: 0,
      extras: 1,
      extraType: "wide",
      isLegal: false,
      isWicket: false,
      wicketType: null,
      dismissedPlayer: null,
    };
  }

  if (random < 0.12) {
    return {
      runs: 1,
      batsmanRuns: 0,
      extras: 1,
      extraType: "no-ball",
      isLegal: false,
      isWicket: false,
      wicketType: null,
      dismissedPlayer: null,
    };
  }

  if (random < 0.18) {
    return {
      runs: 0,
      batsmanRuns: 0,
      extras: 0,
      extraType: "none",
      isLegal: true,
      isWicket: true,
      wicketType: "bowled",
      dismissedPlayer: batsmen[
        Math.floor(Math.random() * batsmen.length)
      ],
    };
  }

  const runs = [0, 1, 2, 3, 4, 6][
    Math.floor(Math.random() * 6)
  ];

  return {
    runs,
    batsmanRuns: runs,
    extras: 0,
    extraType: "none",
    isLegal: true,
    isWicket: false,
    wicketType: null,
    dismissedPlayer: null,
  };
};

// Create demo match if it doesn't exist
exports.initializeDemoMatch = async () => {
  let match = await Match.findOne({
    matchId: MATCH_ID,
  });

  if (!match) {
    match = await Match.create({
      matchId: MATCH_ID,
      title: "Krikbuzz Live Demo Match",
      format: "T20",

      teamA: {
        name: "India",
        shortName: "IND",
      },

      teamB: {
        name: "Australia",
        shortName: "AUS",
      },

      innings: [
        {
          inningsNumber: 1,
          battingTeam: "India",
          bowlingTeam: "Australia",
          runs: 0,
          wickets: 0,
          legalBalls: 0,
          extras: 0,
          status: "live",
        },
      ],

      currentInnings: 1,
      status: "live",
      matchType: "demo",
      venue: "Krikbuzz Demo Stadium",
      startedAt: new Date(),
    });
  }

  return match;
};

// Generate and publish one ball
exports.simulateBall = async () => {
  const match = await Match.findOne({
    matchId: MATCH_ID,
    status: "live",
  });

  if (!match) {
    throw new Error("Live demo match not found");
  }

  const innings = match.currentInnings;

  const inningsData = match.innings.find(
    (item) => item.inningsNumber === innings
  );

  if (!inningsData) {
    throw new Error("Current innings not found");
  }

  // Stop if innings is complete.
  if (inningsData.wickets >= 10) {
    throw new Error("Demo innings completed");
  }

  const legalBalls = inningsData.legalBalls;

  const over = Math.floor(legalBalls / 6);
  const ballInOver = (legalBalls % 6) + 1;

  // Lock predictions when the over starts.
  if (ballInOver === 1) {
    await Prediction.updateMany(
      {
        matchId: match._id,
        innings,
        over,
        status: "pending",
      },
      {
        $set: {
          status: "locked",
        },
      }
    );
  }

  const ballData = generateBallData();

  // Atomically allocate a sequence number.
  const updatedMatch = await Match.findOneAndUpdate(
    {
      _id: match._id,
      status: "live",
    },
    {
      $inc: {
        lastBallSeq: 1,
      },
    },
    {
      new: true,
    }
  );

  if (!updatedMatch) {
    throw new Error("Unable to allocate ball sequence");
  }

  const batsman = batsmen[
    Math.floor(Math.random() * batsmen.length)
  ];

  const bowler = bowlers[
    Math.floor(Math.random() * bowlers.length)
  ];

  // Save ball in MongoDB
  const ball = await Ball.create({
    matchId: match._id,

    seq: updatedMatch.lastBallSeq,

    innings,
    over,
    ballInOver,

    batsman,
    bowler,

    ...ballData,

    totalScore: ballData.runs,

    commentary: "",
    commentaryStatus: "pending",
  });

  // Update scoreboard
  await updateScoreboard(match._id, ball);

  // Broadcast immediately; AI must not block live feed.
  const payload = {
    type: "ball",
    seq: ball.seq,
    matchId: MATCH_ID,
    innings: ball.innings,
    over: ball.over,
    ballInOver: ball.ballInOver,
    batsman: ball.batsman,
    bowler: ball.bowler,
    runs: ball.runs,
    batsmanRuns: ball.batsmanRuns,
    extras: ball.extras,
    extraType: ball.extraType,
    isLegal: ball.isLegal,
    isWicket: ball.isWicket,
    wicketType: ball.wicketType,
    totalScore: ball.totalScore,
    playedAt: ball.playedAt,
  };

  broadcastBall(MATCH_ID, payload);

  // Generate AI commentary asynchronously.
  generateCommentary(payload)
    .then(async (commentary) => {
      await Ball.updateOne(
        { _id: ball._id },
        {
          $set: {
            commentary,
            commentaryStatus: "completed",
          },
        }
      );

      broadcastMessage(MATCH_ID, {
        type: "commentary",
        seq: ball.seq,
        commentary,
      });
    })
    .catch(async (error) => {
      console.error("Commentary update failed:", error.message);

      await Ball.updateOne(
        { _id: ball._id },
        {
          $set: {
            commentaryStatus: "failed",
          },
        }
      );
    });

  // Score predictions after six legal deliveries.
  if (ball.isLegal && ball.ballInOver === 6) {
    const result = await scoreCompletedOver(
      match._id,
      innings,
      over
    );

    broadcastMessage(MATCH_ID, {
      type: "overCompleted",
      ...result,
    });
  }

  return payload;
};

// Start continuous simulator
exports.startSimulator = async () => {
  if (simulatorTimer) {
    console.log("Simulator is already running");
    return;
  }

  await exports.initializeDemoMatch();

  console.log("Krikbuzz Demo Simulator Started");

  const run = async () => {
    if (isProcessing) return;

    isProcessing = true;

    try {
      const ball = await exports.simulateBall();

      console.log(
        `Ball generated: ${ball.seq} | ${ball.over}.${ball.ballInOver}`
      );
    } catch (error) {
      console.error("Simulator Error:", error.message);
    } finally {
      isProcessing = false;
    }
  };

  // Generate first ball immediately.
  await run();

  // Generate subsequent balls every 3 seconds.
  simulatorTimer = setInterval(run, INTERVAL);
};

// Stop simulator
exports.stopSimulator = () => {
  if (simulatorTimer) {
    clearInterval(simulatorTimer);
    simulatorTimer = null;
  }

  console.log("Krikbuzz Simulator Stopped");
};
