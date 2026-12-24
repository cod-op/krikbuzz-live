# Krikbuzz Live — React frontend

A responsive React + Vite frontend for the supplied Krikbuzz Express backend.

## Requirements
- Node.js 18+
- The backend running (default `http://localhost:5000`)
- MongoDB and backend environment variables configured on the server

## Run locally
```bash
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173`.

## Production build
```bash
npm run build
npm run preview
```
Deploy the `dist/` directory to a static hosting provider.

## Environment
```env
VITE_API_URL=http://localhost:5000
VITE_WS_URL=ws://localhost:5000
VITE_SITE_URL=https://your-domain.example
VITE_DEFAULT_MATCH_ID=demo
```
For HTTPS deployment, set `VITE_WS_URL` to `wss://your-api-domain`.

## Backend routes used
- `POST /api/auth/signup`, `POST /api/auth/login`
- `GET /api/matches`, `GET /api/matches/:id`
- `GET /api/matches/:id/balls?since=seq`
- `GET /api/matches/:id/leaderboard`
- `GET /api/matches/:id/chat`, `POST /api/matches/:id/chat`
- `POST /api/matches/:id/predictions`
- `POST /api/matches/:id/ask`
- WebSocket `/ws?matchId=demo&since=seq`

The frontend follows the response shapes in the uploaded server project. The current backend's chat controller returns saved messages through REST; it does not broadcast chat events to WebSocket clients yet. Therefore this frontend submits and displays the sender's own message, but cross-client realtime chat requires the backend broadcast fix.

## Important backend compatibility notes
1. The uploaded server's match list and match detail endpoints are compatible with this client.
2. The current `POST /api/matches/:id/ask` controller should return `{ answer }` for the Ask the Match component.
3. The uploaded server's `/api/matches/:id/simulate` route is commented out; admin simulation UI is intentionally not shown.
4. The backend chat controller currently does not broadcast newly saved chat messages to the WebSocket hub. Add a `broadcastMessage(matchId, { type: "chat", chat: message })` after save, and subscribe to `type === "chat"` on the client, to make chat realtime across fans.
5. Public signup only creates `fan` accounts. Admin role must be provisioned securely outside public signup.

## SEO notes
This app includes page titles, descriptions, canonical URLs, Open Graph basics, `robots.txt`, and a sitemap template. Replace `example.com` in `public/sitemap.xml` with the production domain. Because this is a Vite SPA, search engines that do not render JavaScript may not see page-specific metadata; for strongest SEO, prerender routes or move to an SSR framework such as Next.js.

## WebSocket behavior
The hook tracks the latest received ball `seq` and reconnects with that sequence as `since`, allowing the backend to replay missed deliveries. Commentary messages are applied to the matching ball. The backend's chat event is not yet emitted in the uploaded code.
