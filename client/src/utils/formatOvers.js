export function formatOvers(legalBalls = 0) {
  const balls = Number(legalBalls) || 0;
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}
export function runRate(runs = 0, legalBalls = 0) {
  return legalBalls > 0 ? (runs / (legalBalls / 6)).toFixed(2) : "0.00";
}
export function currentInnings(match) {
  return match?.innings?.find((item) => item.inningsNumber === match.currentInnings) || match?.innings?.[0] || null;
}
