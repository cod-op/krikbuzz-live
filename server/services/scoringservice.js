
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");

const BUCKETS = ["0-5", "6-10", "11+"];

const getBucket = (runs) => {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
};

const getPoints = (predicted, actual) => {
  const predictedIndex = BUCKETS.indexOf(predicted);
  const actualIndex = BUCKETS.indexOf(actual);

  if (predictedIndex === -1 || actualIndex === -1) {
    return 0;
  }

  if (predictedIndex === actualIndex) return 10;

  if (Math.abs(predictedIndex - actualIndex) === 1) {
    return 3;
  }

  return 0;
};

// Update scoreboard after every ball
exports.updateScoreboard = async (matchId, ball) => {
  const match = await Match.findById(matchId);

  if (!match) {
    throw new Error("Match not found");
  }

  const inningsNumber = ball.innings;

  const inningsData = match.innings.find(
    (item) => item.inningsNumber === inningsNumber
  );

  if (!inningsData) {
    throw new Error("Innings not found");
  }

  const result = await Match.updateOne(
    {
      _id: matchId,
      innings: {
        $elemMatch: {
          inningsNumber,
          legalBalls: inningsData.legalBalls,
        },
      },
    },
    {
      $inc: {
        "innings.$[inn].runs": ball.totalScore,
        "innings.$[inn].wickets": ball.isWicket ? 1 : 0,
        "innings.$[inn].legalBalls": ball.isLegal ? 1 : 0,
        "innings.$[inn].extras": ball.extras,
      },
    },
    {
      arrayFilters: [
        {
          "inn.inningsNumber": inningsNumber,
        },
      ],
    }
  );

  if (result.modifiedCount !== 1) {
    throw new Error("Scoreboard update conflict");
  }

  return Match.findById(matchId).lean();
};

// Calculate and save prediction points after an over
exports.scoreCompletedOver = async (
  matchId,
  innings,
  over
) => {
  const balls = await Ball.find({
    matchId,
    innings,
    over,
  }).lean();

  const legalBalls = balls.filter((ball) => ball.isLegal).length;

  // Do not score an incomplete over.
  if (legalBalls < 6) {
    return {
      scored: false,
      message: "Over is not completed yet",
    };
  }

  const totalRuns = balls.reduce(
    (total, ball) => total + ball.totalScore,
    0
  );

  const actualBucket = getBucket(totalRuns);

  const predictions = await Prediction.find({
    matchId,
    innings,
    over,
    status: { $in: ["pending", "locked"] },
  }).lean();

  if (predictions.length === 0) {
    return {
      scored: true,
      actualRuns: totalRuns,
      actualBucket,
      scoredCount: 0,
    };
  }

  const operations = predictions.map((prediction) => ({
    updateOne: {
      filter: {
        _id: prediction._id,
        status: { $in: ["pending", "locked"] },
      },
      update: {
        $set: {
          actualBucket,
          points: getPoints(prediction.bucket, actualBucket),
          status: "scored",
          scoredAt: new Date(),
        },
      },
    },
  }));

  await Prediction.bulkWrite(operations);

  return {
    scored: true,
    actualRuns: totalRuns,
    actualBucket,
    scoredCount: predictions.length,
  };
};

module.exports.getBucket = getBucket;
module.exports.getPoints = getPoints;
