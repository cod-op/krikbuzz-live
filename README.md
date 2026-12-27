# Krikbuzz Live 🏏

A mobile-first, real-time cricket match centre built for the AccioJob Full Stack Developer Build. Krikbuzz Live combines persistent ball-by-ball score updates, WebSocket communication and replay, over predictions, fan chat, and AI-powered match features.

## 🚀 Live Demo

- **Frontend:** https://krikbuzz-live-ochre-theta.vercel.app/
- **Backend:** https://krikbuzz-live-s17m.onrender.com
- **GitHub Repository:** https://github.com/cod-op/krikbuzz-live
- **Demo Match ID:** `demo`

> The application uses a live demo match powered by an automated ball simulator. Backend availability depends on the hosting provider and configured environment variables.

## ✨ Features

### 1. Live Cricket Match Experience
- Always-live demo match with match ID `demo`.
- Real-time scoreboard with runs, wickets, overs, and run rate.
- Ball-by-ball delivery feed.
- Persistent ball records with increasing sequence numbers (`seq`).
- WebSocket-based live score broadcasting.
- Reconnection support with missed-ball replay.
- Scoreboard updates based on legal deliveries.

### 2. Authentication and User Roles
- User registration and login.
- JWT-based authentication.
- Password hashing using bcryptjs.
- Server-side role management.
- Fan and Admin roles.
- Protected API routes.
- Admin-only match simulation endpoint.

### 3. Predictions and Leaderboard
- Predict runs for the next over.
- Three prediction buckets:
  - `0-5`
  - `6-10`
  - `11+`
- One prediction per user per over.
- Prediction locking when the over starts.
- Automatic prediction scoring.
- 10 points for an exact prediction.
- 3 points for an adjacent prediction.
- Live leaderboard.

### 4. Fan Chat
- Persistent match-based chat.
- Real-time WebSocket chat broadcasting.
- Message validation.
- Rate limiting: 5 messages per 10 seconds.
- AI-based message moderation.
- Rejected messages return HTTP `422`.

### 5. AI-Powered Features
- AI-assisted ball commentary.
- Asynchronous commentary generation.
- Commentary based on ball data.
- Rule-based fallback when the AI provider is unavailable.
- Ask the Match for questions about stored match statistics.
- Data-grounded answers.
- Unsupported questions are refused rather than answered with invented statistics.
- AI-assisted chat moderation.
- AI-powered innings summary with three highlights.

### 6. Additional Features
- Redis Pub/Sub support for multi-instance coordination.
- PWA support.
- Offline scorecard support.
- Wicket push notification support.
- Voice input for Ask the Match.

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| HTTP Client | Axios |
| Icons | Lucide React |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Realtime | Native WebSocket (`ws`) |
| Scaling | Redis Pub/Sub |
| AI Integration | OpenAI-compatible API, OpenRouter |
| Push Notifications | Web Push, VAPID |

## 📁 Project Structure

```text
krikbuzz-live/
│
├── README.md
├── ARCHITECTURE.md
│
├── client/
│   ├── .env.example
│   ├── package.json
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       ├── services/
│       └── utils/
│
└── server/
    ├── .env.example
    ├── package.json
    ├── app.js
    ├── server.js
    ├── config/
    ├── controllers/
    ├── middleware/
    ├── models/
    ├── routes/
    ├── services/
    ├── sockets/
    ├── tests/
    └── utils/
```

## ⚙️ Installation and Setup

### Prerequisites

- Node.js 18 or newer.
- npm.
- MongoDB database.
- Optional Redis instance.
- Optional OpenRouter or compatible LLM API key.

### 1. Clone Repository

```bash
git clone https://github.com/cod-op/krikbuzz-live.git

cd krikbuzz-live
```

### 2. Backend Setup

```bash
cd server

npm install
```

Create a `.env` file using `.env.example`.

Configure the following environment variables:

```env
PORT=5000
NODE_ENV=development

MONGO_URI=mongodb://127.0.0.1:27017/krikbuzz-live

JWT_SECRET=your_secure_random_secret_at_least_32_characters

CLIENT_URL=http://localhost:5173
```

For AI features:

```env
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=openrouter/free
```

For Redis:

```env
REDIS_URL=your_redis_connection_url
```

For admin account initialization:

```env
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_secure_admin_password
```

Start the backend:

```bash
npm run dev
```

Backend default URL:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

Expected response:

```json
{
  "status": "ok"
}
```

### 3. Frontend Setup

Open another terminal:

```bash
cd client

npm install
```

Create a `.env` file using `.env.example`.

Configure:

```env
VITE_API_URL=http://localhost:5000

VITE_WS_URL=ws://localhost:5000

VITE_SITE_URL=http://localhost:5173

VITE_DEFAULT_MATCH_ID=demo
```

Start the frontend:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

### 4. Production Build

Frontend:

```bash
cd client

npm run build
```

Backend:

```bash
cd server

npm install

npm start
```

Configure production environment variables through the respective hosting dashboards.

## 🔐 Environment Variables

### Client Variables

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API URL |
| `VITE_WS_URL` | WebSocket URL |
| `VITE_SITE_URL` | Frontend site URL |
| `VITE_DEFAULT_MATCH_ID` | Default match ID |

### Server Variables

| Variable | Description |
|---|---|
| `PORT` | Server port |
| `NODE_ENV` | Environment |
| `MONGO_URI` | MongoDB connection |
| `JWT_SECRET` | JWT signing secret |
| `CLIENT_URL` | Allowed frontend origin |
| `OPENROUTER_API_KEY` | OpenRouter API key |
| `OPENROUTER_MODEL` | AI model |
| `LLM_API_URL` | Custom LLM endpoint |
| `LLM_API_KEY` | Custom LLM API key |
| `LLM_MODEL` | Custom LLM model |
| `REDIS_URL` | Redis connection |
| `ADMIN_EMAIL` | Initial admin email |
| `ADMIN_PASSWORD` | Initial admin password |
| `VAPID_PUBLIC_KEY` | Web Push public key |
| `VAPID_PRIVATE_KEY` | Web Push private key |
| `VAPID_SUBJECT` | Web Push contact |

Never commit real `.env` files, passwords, API keys, or secrets to GitHub.

## 🔌 API Endpoints

All endpoints use the backend base URL.

**Authentication**

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register user |
| POST | `/api/auth/login` | Login user |

**Matches and Live Feed**

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/matches` | Get matches |
| GET | `/api/matches/:id` | Get match details |
| GET | `/api/matches/:id/balls?since=0` | Get balls after sequence |
| POST | `/api/matches/:id/simulate` | Admin-only simulation |

**Predictions and Leaderboard**

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/matches/:id/predictions` | Submit prediction |
| GET | `/api/matches/:id/leaderboard` | Get leaderboard |

**Fan Chat and AI**

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/matches/:id/chat` | Get chat messages |
| POST | `/api/matches/:id/chat` | Send chat message |
| POST | `/api/matches/:id/ask` | Ask the match |

**Push Notifications**

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/push/key` | Get push public key |
| POST | `/api/push/subscribe` | Subscribe to push notifications |

Protected endpoints require a JWT bearer token:

```http
Authorization: Bearer <JWT_TOKEN>
```

## 🔄 WebSocket Communication

WebSocket endpoint:

```text
ws://localhost:5000/ws?matchId=demo&since=0
```

Production:

```text
wss://your-backend-domain/ws?matchId=demo&since=0
```

The WebSocket server broadcasts ball events to connected clients.

Each ball event includes:

- `type: "ball"`
- An increasing integer `seq`.
- Ball and match information.

When a client reconnects, it sends its last received sequence number through `since`.

The server replays missed persisted balls in sequence order before continuing with buffered live events.

Other events include chat, commentary, innings, and over-related updates.

## 🤖 AI Integration

Krikbuzz Live integrates an OpenAI-compatible LLM API through the backend AI service.

### AI Commentary
- Generates commentary asynchronously.
- Uses ball information as its source.
- Does not block live score updates.
- Supports batching and rate limiting.
- Uses factual fallback commentary when AI is unavailable.

### Ask the Match
- Uses stored match and ball information.
- Answers questions using verified match data.
- Avoids inventing unsupported statistics.
- Refuses questions that cannot be answered from available data.

### AI Chat Moderation
- Uses an LLM-based moderation decision when configured.
- Includes a local fallback filter.
- Blocks rejected messages with HTTP `422`.

### AI Innings Summary
- Produces three match highlights from innings data.
- Uses stored statistics as the factual source.

## 🧪 Testing

The server includes automated tests using Node.js's built-in test runner.

Run tests:

```bash
cd server

npm test
```

To run contract tests against a running server:

```bash
BASE_URL=http://localhost:5000 npm test
```

Windows PowerShell:

```powershell
$env:BASE_URL="http://localhost:5000"; npm test
```

### Test Coverage

The test suite includes:

- Authentication and API contract flows.
- Prediction scoring rules.
- Ball sequence and replay behavior.
- Chat behavior.
- Ask the Match grounding checks.
- Commentary grounding checks.

### Implementation Status

| Feature | Status |
|---|---|
| User Signup/Login | Implemented |
| JWT Authentication | Implemented |
| Live Score Updates | Implemented |
| WebSocket Connection | Implemented |
| Ball Replay | Implemented |
| Prediction System | Implemented |
| Leaderboard | Implemented |
| Fan Chat and Rate Limiting | Implemented |
| AI Commentary | Implemented |
| Ask the Match | Implemented |
| AI Chat Moderation | Implemented |
| AI Innings Summary | Implemented |
| Redis Pub/Sub Integration | Implemented |
| PWA and Offline Scorecard | Implemented |
| Wicket Push Notifications | Implemented |
| Voice Input | Implemented |

### Performance Testing

- The application supports WebSocket connections and real-time event broadcasting.
- A dedicated 50-client concurrent load test is required to verify performance under that load.
- Sub-second delivery performance should be reported only after measurement in the deployed environment.

> Implementation status describes features present in the project. It should not be interpreted as a claim that every production performance benchmark has passed.

## 🏗️ Architecture

For the detailed system architecture, database models, communication flow, WebSocket replay mechanism, Redis integration, and scalability trade-offs, see:

**[ARCHITECTURE.md](./ARCHITECTURE.md)**

## 🚀 Deployment

| Component | Platform | URL |
|---|---|---|
| Frontend | Vercel | https://krikbuzz-live-ochre-theta.vercel.app/ |
| Backend | Render | https://krikbuzz-live-s17m.onrender.com |
| Repository | GitHub | https://github.com/cod-op/krikbuzz-live |

### Production Configuration

Make sure:

- Frontend API URL points to the deployed backend.
- WebSocket URL uses `wss://` in production.
- Backend CORS allows the deployed frontend origin.
- MongoDB is accessible from the backend.
- Required environment variables are configured.
- The simulator continues running without a local development process.

Note: Free hosting services may sleep or have cold-start delays. Verify availability during the evaluation period.

## 🔒 Security

- Passwords are hashed before storage.
- JWT is used for authentication.
- Server-side role enforcement protects admin operations.
- Protected routes require bearer-token authentication.
- Environment variables hold sensitive credentials.
- Chat requests are rate-limited.
- Input validation and moderation are applied to chat messages.

Never publish production credentials or private API keys.

## 📈 Scalability and Future Improvements

Potential future improvements include:

- Horizontal backend scaling with reliable shared event distribution.
- Improved caching for match snapshots and leaderboard data.
- Dedicated load testing for large concurrent audiences.
- Monitoring and observability.
- More efficient AI request scheduling.
- Enhanced fault tolerance and recovery for external service failures.

## 🧠 AI Development Usage Log

AI-assisted development tools were used during development for coding assistance, debugging, implementation guidance, and documentation support.

The application itself uses an OpenAI-compatible LLM API for commentary, Ask the Match, and moderation.

The developer is responsible for understanding, testing, and maintaining the code.

## 📌 Known Limitations

- Redis-based cross-instance coordination requires a configured and reachable Redis instance.
- Actual 50-client sub-second delivery performance must be measured on the deployed environment.
- AI responses depend on external provider availability, rate limits, and configured API credentials.
- Push notifications require valid VAPID configuration and browser support.
- The AI commentary service may use rule-based fallback commentary when the provider is unavailable.

## 👨‍💻 Author

**Shlok Kumar Patel**

**Full Stack Developer**

- GitHub: https://github.com/cod-op
- Project: https://github.com/cod-op/krikbuzz-live

---

**Built with React, Node.js, MongoDB, WebSockets, Redis and AI. 🏏**