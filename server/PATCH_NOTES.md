# Krikbuzz Live server — improved build

This package is based on the uploaded `server(1).zip`. Existing CommonJS structure, endpoint paths, MongoDB models and response contracts were retained where possible.

## Updated files

- `services/simulatorservice.js`
  - Demo match continues indefinitely by starting a new innings after 10 wickets or 20 overs.
  - Historical balls and the match-wide `lastBallSeq` are preserved.
  - Simulator no longer permanently stops on a completed innings.
  - Shared processing lock prevents timer and admin-triggered simulation from generating overlapping deliveries.
  - Wicket delivery now records the same batsman as `dismissedPlayer`.
- `models/Match.js`
  - Removed the four-innings maximum so the always-live demo can create subsequent innings.
- `services/scoringservice.js`
  - Scoreboard increments are performed atomically against the matching innings.
- `models/Ball.js`, `models/Match.js`, and `sockets/wsHub.js`
  - Persist a scoreboard snapshot with every delivery and retain the current batters and bowler.
  - Emit the nested `{ type: "ball", seq, ball, scoreboard }` event.
  - Replay missed sequences before draining buffered live deliveries, in order.
- `services/aiservice.js`
  - Apply request timeouts, rate-limit commentary generation, and use factual rule-based commentary when AI is unavailable.
  - Apply a local abusive-content filter if AI moderation is unavailable.
  - Answer match questions only from the verified database facts supplied by the controller.
- `controllers/predictioncontroller.js`
  - Prediction lock checks for any delivery in the over, including wides/no-balls (which do not increment legal balls).
  - Restricts submissions to the upcoming over.
  - Uses a match-level active-over marker plus a post-insert check to close the race with the first delivery, including wides/no-balls.
- `controllers/chatcontroller.js`
  - Approved messages are persisted before broadcast and return the same `{ _id, user, text, createdAt }` shape as WebSocket events.
  - Enforces the 5-message/10-second limit across concurrent requests within the server process.
- `controllers/askcontroller.js`
  - Builds verified match facts from MongoDB and calls `answerMatchQuestion()` from the AI service.
  - Supplies current score, overs, run rate, top scorers, wicket takers and recent deliveries.
- `controllers/matchcontroller.js` and `routes/matchroutes.js`
  - Enables admin-only `POST /api/matches/:id/simulate` for the `demo` match.
- `utils/asyncHandler.js`, `utils/constants.js`, `utils/httpError.js`, `utils/generateToken.js`
  - Converts inconsistent ES module exports to CommonJS to match the server package configuration (`"type": "commonjs"`).

## Run locally

1. Extract this folder and run `npm install`.
2. Copy `.env.example` to `.env` and set `MONGO_URI`, a strong `JWT_SECRET`, and `OPENROUTER_API_KEY`.
3. Run `npm run dev`.
4. Check `GET http://localhost:5000/api/health`.
5. Check `GET http://localhost:5000/api/matches/demo/balls?since=0` and watch `seq` increase every three seconds.

## Important notes

- This is a source-level patch. It has not been integration-tested against your MongoDB instance, deployed host, or 50 simultaneous WebSocket clients in this environment.
- `OPENROUTER_API_KEY` is optional for live scoring and chat. If unavailable, commentary and moderation use local rule-based fallbacks; match Q&A responds only with facts verified from MongoDB.
- Chat events are broadcast after persistence, and the React match view merges them with chat history without duplicate messages.
- The demo creates a new innings after each completed T20 innings. It intentionally does not mark the overall demo match completed, so the `demo` match remains live.
- Existing databases may contain a completed `demo` match. On startup the service appends a new innings and reactivates it; it does not delete historical balls.

## Round 2 fixes
- Demo no longer stops after 4 innings; ball and score snapshot are saved atomically.
- Predictions accept the next not-yet-started over (see `predictionWindow`).
- Replay uses stored snapshots and fills live gaps from the DB; heartbeat added.
- AI commentary is batched; Ask uses the LLM only to pick an intent, code computes numbers.
- Chat limit counts every attempt. Admin is seeded from env. Run tests with `npm test`.
- G1: Redis pub/sub, simulator leader lock and shared rate limit (set REDIS_URL).
- G2: innings summary with 3 highlights (match.innings[].summary, `inningsSummary` event).
- Contract tests: `BASE_URL=http://localhost:5000 npm test`.
- Web client in `public/` (served by the same server), PWA, voice Ask, wicket push alerts.
