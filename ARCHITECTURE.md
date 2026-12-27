# Krikbuzz Live — Architecture

## 1. System overview

Krikbuzz Live is a React/Vite single-page client backed by an Express API, MongoDB persistence, and a native WebSocket server. The server owns authentication, match state, scoring, prediction rules, chat moderation, and the demo simulator. Redis is an optional coordination layer for deployments with more than one server instance. An OpenAI-compatible LLM endpoint is called from the server for AI-assisted features.

```mermaid
flowchart TB
    FAN[Fan / Admin browser]
    UI[React + Vite client\nScoreboard · Ball feed · Predictions · Chat · Ask]
    API[Express REST API\nAuth · Matches · Predictions · Chat · Ask]
    WS[WebSocket hub /ws\nReplay · Ordered delivery · Fan-out]
    SIM[Demo ball simulator\nmatchId = demo]
    AI[AI service\nCommentary · Moderation · Ask intent · Summary]
    DB[(MongoDB\nUsers · Matches · Balls · Predictions · Chats)]
    REDIS[(Optional Redis\nPub/Sub · shared coordination)]
    PUSH[Web Push / VAPID]
    LLM[OpenAI-compatible LLM provider]

    FAN --> UI
    UI -->|HTTP + Bearer JWT| API
    UI <-->|WebSocket| WS
    API <--> DB
    WS <--> DB
    SIM --> DB
    SIM --> WS
    SIM --> AI
    API --> AI
    AI <--> LLM
    API <--> REDIS
    WS <--> REDIS
    SIM <--> REDIS
    SIM --> PUSH
    PUSH --> FAN
```

## 2. Runtime responsibilities

### Client

- React pages provide Home, Match, Login, Signup, and Profile experiences.
- Match components render the scoreboard, ball feed, commentary, prediction card, leaderboard, fan chat, Ask the Match, and wicket alerts.
- The demo match centre shows a one-delivery manual simulation control to admins; the API independently enforces the admin role.
- `src/services/` contains HTTP service modules. The Axios client adds the stored JWT bearer token and handles an unauthorized response by clearing local auth state.
- `src/hooks/useWebSocket.js` manages the live connection and reconnect behavior. It resumes using the last received ball sequence so the server can replay missed deliveries.
- Vite environment variables configure API, WebSocket, site, and default match URLs. Only public client configuration belongs in `VITE_*` variables; never put private API keys in client variables.

### HTTP API

`server.js` loads environment variables, validates required configuration, connects to MongoDB, seeds an initial admin if credentials are configured, initializes the event bus, attaches the WebSocket server to the HTTP server, and starts the demo simulator.

`app.js` configures CORS and JSON parsing, serves static PWA assets, exposes `/api/health`, mounts the API routers, and installs not-found/error middleware.

Controllers implement the application use cases. Authentication middleware verifies JWTs; admin middleware restricts the manual simulator endpoint to admins.

### Demo simulator

- The server initializes or repairs the persistent `demo` match during startup.
- The simulator generates a delivery, updates the match's sequence counter and innings state, stores the ball and scoreboard snapshot, then broadcasts the ball event.
- Legal balls increment the legal-ball count; wides and no-balls do not. The innings score includes delivery runs and extras according to the scoring service.
- At the end of an innings (10 wickets or the configured T20 legal-ball limit), the simulator creates the next innings so the demo can continue cycling.
- Commentary generation and innings summary work asynchronously after the score event path; they do not hold up the initial live ball broadcast.

## 3. Realtime delivery and reconnect replay

The WebSocket endpoint is:

```text
/ws?matchId=demo&since=<last-seen-seq>
```

The intended delivery flow is:

1. The client stores the highest ball `seq` it has processed.
2. On initial connection or reconnect, it sends that value as `since`.
3. The server resolves the match and queries persisted balls where `seq > since`, sorted ascending.
4. While replay is in progress, newly arriving live ball events are buffered for that client.
5. The server delivers replayed events in sequence order, then drains buffered live events in order while ignoring already-delivered sequence values.
6. The client deduplicates/guards sequence progression and updates the scorecard from the ball event's stored scoreboard snapshot.

This design uses MongoDB as the durable source for replay and WebSocket as the low-latency notification channel. The project includes a 50-client replay scenario in `server/tests/contract.test.js`; that test should be run against the target environment. It is not, by itself, proof that every fan receives every event in under one second. Measure end-to-end fan-out latency on the deployed service before making that claim.

## 4. Data model

All primary application records are MongoDB/Mongoose documents.

### User (`models/User.js`)

- `name`, `email`, `password` (bcrypt hash), `role` (`fan` or `admin`), `avatar`, `isActive`, `lastLogin`, timestamps.
- Email is normalized to lowercase and unique.
- Password is excluded from normal query selection and JSON serialization.
- Public signup explicitly creates the `fan` role. The initial admin is seeded from server environment variables.

### Match (`models/Match.js`)

- Public stable `matchId` (the demo uses `demo`), title, format, teams, venue, match type, status, current innings, innings array, `lastBallSeq`, `activeOverKey`, timestamps.
- Each innings stores batting/bowling team, striker/non-striker/bowler, runs, wickets, legal balls, extras, status, and optional summary.
- `lastBallSeq` is the match-wide sequence allocator. `activeOverKey` records the over whose first delivery has started and is used by prediction-window logic.

### Ball (`models/Ball.js`)

- References a Match and stores unique match-wide `seq`, innings, over, ball-in-over, batter, bowler, runs, batter runs, extras, extra type, legality, wicket details, total score, commentary state, scoreboard snapshot, and played timestamp.
- Unique compound index: `{ matchId: 1, seq: 1 }`.
- Additional compound index supports innings/over delivery retrieval.
- A scoreboard snapshot is attached to each delivery so replay can restore the score as it stood at that ball.

### Prediction (`models/Prediction.js`)

- References match and user; stores innings, over, selected bucket, actual bucket, points, status, and timestamps.
- Allowed buckets: `0-5`, `6-10`, `11+`.
- Unique compound index `{ matchId, userId, innings, over }` prevents duplicate predictions by a fan for an over.
- Scoring awards 10 points for the exact bucket and 3 for an adjacent bucket; otherwise 0.

### Chat (`models/Chat.js`)

- References match and user; stores username, text, moderation status/reason, whether AI moderation was used, deletion flag, and timestamp.
- Indexes support recent match chat and per-user rate-limit lookups.
- Only approved, non-deleted messages are returned in chat history. Messages are persisted before broadcast.

## 5. Prediction lifecycle

1. The match response exposes the next prediction window (`innings`, `over`) that has not started.
2. An authenticated fan submits one of the three allowed buckets.
3. The controller checks the match, prediction window, and whether the over has started.
4. The unique compound index prevents duplicate user/match/innings/over entries even if requests race.
5. The simulator closes the prediction window when the first delivery of the over begins, including an illegal delivery.
6. Once the over is complete, the scoring service calculates the actual runs bucket and awards 10, 3, or 0 points.
7. The leaderboard aggregates points from persisted predictions.

## 6. Chat and moderation

- Sending chat requires a valid bearer token.
- Text is trimmed and limited to 500 characters.
- The rate limit is five attempts per user per ten seconds. Redis-backed shared limiting is used when configured; otherwise the server has an in-process fallback.
- The AI service attempts moderation when an LLM key is configured. If moderation rejects a message, the API responds with HTTP `422`; rate-limit violations respond with HTTP `429`.
- Approved messages are saved to MongoDB before a `type: "chat"` WebSocket event is broadcast.
- The AI-unavailable fallback is a local abusive-content filter, not a guarantee of comprehensive multilingual moderation. This limitation should be considered in production.

## 7. AI feature boundaries

### Ball commentary

The simulator broadcasts and persists the delivery first. Commentary is requested asynchronously from the AI service using delivery facts. Requests are batched and rate-limited. Returned lines are stored on the Ball and sent as a separate commentary event. If the provider is unavailable or a line cannot be used, the service has a factual rule-based fallback. The initial live score path does not wait for the LLM.

### Ask the Match

The Ask controller reads the current innings and stored balls from MongoDB, then builds a bounded facts object (score, overs, run rate, batter runs, wicket takers, and recent deliveries). Question intent is classified against supported intents. Application code formats numerical answers from the facts object; unsupported questions are refused. The model is not treated as the source of match statistics.

### Innings summary

When an innings ends, the summary service computes highlights from persisted ball data (top scorer, leading wicket taker or no wicket, and boundary counts). The LLM may phrase a short summary using the computed facts. The summary and highlights are stored on the innings record and emitted as an innings-summary event.

## 8. API and access control

| Route | Access | Notes |
|---|---|---|
| `GET /api/health` | Public | Health status |
| `POST /api/auth/signup` | Public | Creates fan only |
| `POST /api/auth/login` | Public | Returns JWT and user |
| `GET /api/matches` | Public | Match list |
| `GET /api/matches/:id` | Public | Match detail |
| `GET /api/matches/:id/balls?since=<seq>` | Public | Ordered ball history after sequence |
| `POST /api/matches/:id/simulate` | Admin | Manual demo delivery |
| `POST /api/matches/:id/predictions` | Authenticated fan | Submit next-over prediction |
| `GET /api/matches/:id/leaderboard` | Public | Prediction standings |
| `GET /api/matches/:id/chat` | Public | Recent approved messages |
| `POST /api/matches/:id/chat` | Authenticated fan | Moderated chat message |
| `POST /api/matches/:id/ask` | Public | Ask about match data |
| `GET /api/push/key` | Public | VAPID public key when configured |
| `POST /api/push/subscribe` | Authenticated fan | Save push subscription |

Protected HTTP requests use `Authorization: Bearer <token>`. The admin role is checked on the server, not trusted from client UI state.

## 9. Scale-out design and trade-offs

### Current design choices

- MongoDB is the durable source of truth for balls, sequence history, predictions, chat, and users.
- WebSockets deliver low-latency updates; persisted sequence history supports reconnect replay.
- Redis is optional and used for cross-instance event distribution and shared coordination when configured.
- AI calls are deliberately outside the critical live score path to avoid provider latency/rate limits delaying score delivery.
- The demo simulator is a continuously running synthetic match generator, not a live external cricket data feed.

### What needs attention at 100,000 concurrent fans

A single Node process and a single WebSocket hub will become the first scaling constraint: connection memory, file descriptors, event-loop work, and per-ball fan-out all grow with connected clients. A production scale-out plan would include:

1. Multiple stateless API/WebSocket instances behind a WebSocket-capable load balancer, with sticky connections if required by the hosting/load-balancing setup.
2. Redis Pub/Sub or a durable streaming layer to distribute match events to every WebSocket instance. Redis Pub/Sub alone is not durable; MongoDB sequence history remains necessary for replay.
3. Backpressure and bounded per-client buffers so slow clients cannot cause unbounded memory growth.
4. Horizontal partitioning/sharding by match or match ID, and appropriate MongoDB indexes/read capacity for replay queries.
5. Separate worker queues for commentary, moderation, summaries, and push delivery, with provider rate limits, retries, timeouts, and dead-letter handling.
6. Load tests that measure p50/p95/p99 fan-out latency, reconnect replay duration, dropped connections, CPU, memory, database query latency, and Redis throughput.
7. Monitoring, structured logs, health checks, graceful shutdown, and alerting.

These are scale-out considerations, not a claim that the current deployment has been load-tested at 100,000 concurrent connections.

## 10. Configuration and operational security

- Required server settings: `MONGO_URI` and a `JWT_SECRET` of at least 32 characters.
- Keep all server secrets in the hosting provider's environment settings. Never commit `.env` files, LLM keys, MongoDB credentials, JWT secrets, admin passwords, or VAPID private keys.
- Browser-exposed `VITE_*` variables are public. They may contain service URLs and public match configuration only.
- Use HTTPS/WSS in production and configure `CLIENT_URL` to the exact deployed frontend origin.
- Use a dedicated demo/test account for evaluators; do not publish a personal account or production administrator credentials.

## 11. Verification

Run unit tests:

```bash
cd server
npm test
```

Run the API contract suite against a running test server:

```bash
BASE_URL=http://localhost:5000 npm test
```

The included contract tests exercise API flows, fan/admin access, sequence replay, a 50-client replay scenario, prediction duplication, chat moderation/rate limiting, and Ask response shape. Run them against the actual deployment/test database and record the output. Separately run a latency/load test to verify the one-second realtime requirement; the existence of a 50-client test does not establish a measured sub-second result.
