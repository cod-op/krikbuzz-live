// Pure game rules (no DB), so they are unit-testable.
const BUCKETS = ["0-5", "6-10", "11+"];
const MAX_OVERS = 20;
const getBucket = (runs) => (runs <= 5 ? "0-5" : runs <= 10 ? "6-10" : "11+");
const getPoints = (predicted, actual) => {
  const p = BUCKETS.indexOf(predicted), a = BUCKETS.indexOf(actual);
  if (p < 0 || a < 0) return 0;
  return p === a ? 10 : Math.abs(p - a) === 1 ? 3 : 0;
};
// The over fans can predict now: the first one that has not started.
const openOver = ({ currentInnings, activeOverKey }) => {
  const [i, o] = String(activeOverKey || "").split(":").map(Number);
  const over = i === currentInnings ? o + 1 : 0;
  return over >= MAX_OVERS
    ? { innings: currentInnings + 1, over: 0 }
    : { innings: currentInnings, over };
};
const withRates = (inn) => ({
  ...inn,
  overs: `${Math.floor(inn.legalBalls / 6)}.${inn.legalBalls % 6}`,
  runRate: inn.legalBalls ? Number(((inn.runs * 6) / inn.legalBalls).toFixed(2)) : 0,
});
module.exports = { BUCKETS, getBucket, getPoints, openOver, withRates };
