
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");

const { getBucket, getPoints } = require("../utils/rules");

// Update scoreboard after every ball
exports.updateScoreboard = async (matchId, innings) => {
  await Match.updateOne(
    { _id: matchId },
    { $set: { "innings.$[inn]": innings } },
    { arrayFilters: [{ "inn.inningsNumber": innings.inningsNumber }] }
  );
};

// Calculate and save prediction points after an over
exports.scoreCompletedOver = async (
  matchId,
  innings,
  over,
  force = false
) => {
  const balls = await Ball.find({
    matchId,
    innings,
    over,
  }).lean();

  const legalBalls = balls.filter((ball) => ball.isLegal).length;

  // Do not score an incomplete over.
  if (legalBalls < 6 && !force) {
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
