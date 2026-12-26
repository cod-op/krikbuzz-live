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

## Features
Live score and replay over WebSocket, predictions, leaderboard, chat, Ask (text and voice), innings summary, PWA offline scorecard, wicket alerts.

## Deploy
Set the `VITE_*` variables in the host (use `https://` and `wss://`), and set the backend `CLIENT_URL` to this site's address.

## SEO notes
This app includes page titles, descriptions, canonical URLs, Open Graph basics, `robots.txt`, and a sitemap template. Replace `example.com` in `public/sitemap.xml` with the production domain. Because this is a Vite SPA, search engines that do not render JavaScript may not see page-specific metadata; for strongest SEO, prerender routes or move to an SSR framework such as Next.js.

## WebSocket behavior
The hook remembers the last ball `seq` and reconnects with it as `since`; the server replays missed balls before live ones.
