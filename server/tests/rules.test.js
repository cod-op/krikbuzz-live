const test = require("node:test");
const assert = require("node:assert");
const { getPoints, getBucket, openOver, withRates } = require("../utils/rules");
const ai = require("../services/aiservice");

const ball = { batsman: "Virat Kohli", bowler: "Pat Cummins", runs: 4, batsmanRuns: 4, extras: 0, extraType: "none", isWicket: false };
const facts = ai.buildFacts(withRates({ battingTeam: "India", runs: 4, wickets: 0, legalBalls: 1, extras: 0 }), [ball]);
const ask = (q) => ai.answerFromIntent(ai.ruleIntent(q, ["Virat Kohli", "Pat Cummins"]), facts);

test("buckets and points", () => {
  assert.equal(getBucket(6), "6-10");
  assert.equal(getPoints("0-5", "0-5"), 10);
  assert.equal(getPoints("0-5", "6-10"), 3);
  assert.equal(getPoints("0-5", "11+"), 0);
});
test("open over is always one not yet started", () => {
  assert.deepEqual(openOver({ currentInnings: 1, activeOverKey: "1:3" }), { innings: 1, over: 4 });
  assert.deepEqual(openOver({ currentInnings: 1, activeOverKey: "1:19" }), { innings: 2, over: 0 });
  assert.deepEqual(openOver({ currentInnings: 2, activeOverKey: "1:19" }), { innings: 2, over: 0 });
});
test("ask answers from data and refuses the rest", () => {
  assert.match(ask("who is the top scorer?"), /Virat Kohli, 4 runs/);
  assert.match(ask("how many runs has Kohli scored?"), /has 4 runs/);
  assert.match(ask("who will win?"), /cannot answer/);
});
test("invented commentary is rejected", () => {
  assert.equal(ai.isGrounded("Kohli moves to 50!", ball), false);
  assert.equal(ai.isGrounded("Kohli drives for four.", ball), true);
});
