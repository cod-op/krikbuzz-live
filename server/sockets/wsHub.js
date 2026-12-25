const { WebSocketServer, WebSocket } = require("ws");
const { URL } = require("url");
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const bus = require("../services/bus");

const matchClients = new Map();

let webSocketServer;

const sendMessage = (socket, data) => {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(data));
  }
};

const getMatchClients = (matchId) => {
  if (!matchClients.has(matchId)) {
    matchClients.set(matchId, new Set());
  }

  return matchClients.get(matchId);
};

const ballEvent = (ball, scoreboard) => {
  const { scoreboard: stored, ...data } = ball;
  return { type: "ball", seq: ball.seq, ball: data, scoreboard: stored || scoreboard || null };
};

const deliver = (client, message) => {
  if (message.seq <= client.lastSentSeq) return;
  sendMessage(client.ws, message);
  client.lastSentSeq = message.seq;
};

// Replay from the DB, then drain balls that arrived meanwhile, always in order.
const catchUp = async (client) => {
  client.replaying = true;
  const missed = await Ball.find({ matchId: client.dbId, seq: { $gt: client.lastSentSeq } })
    .sort({ seq: 1 })
    .lean();
  for (const ball of missed) deliver(client, ballEvent(ball));
  [...client.pendingLive.values()].sort((a, b) => a.seq - b.seq).forEach((m) => deliver(client, m));
  client.pendingLive.clear();
  client.replaying = false;
};

// Attach WebSocket to HTTP server
const attachWebSocketServer = (httpServer) => {
  webSocketServer = new WebSocketServer({
    noServer: true,
    maxPayload: 16 * 1024,
  });

  httpServer.on("upgrade", (request, socket, head) => {
    const url = new URL(
      request.url,
      `http://${request.headers.host}`
    );

    if (url.pathname !== "/ws") {
      socket.destroy();
      return;
    }

    webSocketServer.handleUpgrade(
      request,
      socket,
      head,
      (ws) => {
        webSocketServer.emit("connection", ws, request);
      }
    );
  });

  webSocketServer.on("connection", async (ws, request) => {
    const url = new URL(
      request.url,
      `http://${request.headers.host}`
    );

    const matchId = url.searchParams.get("matchId");
    const sinceValue = url.searchParams.get("since") || "0";

    const since = Number(sinceValue);

    if (
      !matchId ||
      !Number.isSafeInteger(since) ||
      since < 0
    ) {
      ws.close(1008, "Invalid matchId or sequence");
      return;
    }

    ws.isAlive = true;
    ws.on("pong", () => { ws.isAlive = true; });
    ws.on("error", (error) => console.error("WebSocket error:", error.message));

    try {
      const match = await Match.findOne({ matchId });
      if (!match) return ws.close(1008, "Match not found");
      if (ws.readyState !== WebSocket.OPEN) return;

      // A "since" ahead of the server (e.g. DB reset) must not silence the feed.
      const client = {
        ws, dbId: match._id, replaying: true, pendingLive: new Map(),
        lastSentSeq: Math.min(since, match.lastBallSeq),
      };
      // Register before reading history so no ball can slip between.
      const clients = getMatchClients(matchId);
      clients.add(client);
      ws.on("close", () => clients.delete(client));

      await catchUp(client);
      sendMessage(ws, { type: "connected", matchId, lastSeq: client.lastSentSeq });
    } catch (error) {
      console.error("WebSocket connection failed:", error);
      ws.close(1011, "Connection failed");
    }
  });

  // Drop dead connections (mobile network loss).
  const heartbeat = setInterval(() => {
    for (const ws of webSocketServer.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);
  webSocketServer.on("close", () => clearInterval(heartbeat));

  console.log("WebSocket server attached at /ws");
  return webSocketServer;
};

// Broadcast a newly saved ball to every connected fan.
const localBall = (matchId, payload) => {
  const message = ballEvent(payload.ball, payload.scoreboard);
  for (const client of matchClients.get(matchId) || []) {
    if (client.replaying) client.pendingLive.set(message.seq, message);
    else if (message.seq <= client.lastSentSeq + 1) deliver(client, message);
    else {
      // Gap: fetch the missing balls from the DB first.
      client.pendingLive.set(message.seq, message);
      catchUp(client).catch(() => client.ws.close(1011, "Replay failed"));
    }
  }
};

const closeWebSocketServer = async () => {
  if (!webSocketServer) return;

  for (const clients of matchClients.values()) {
    for (const clientState of clients) {
      clientState.ws.close(1001, "Server shutting down");
    }
  }

  matchClients.clear();

  await new Promise((resolve) => {
    webSocketServer.close(resolve);
  });

  webSocketServer = null;
};

const localMessage = (matchId, message) => {
  const clients = matchClients.get(matchId);

  if (!clients) return;

  for (const clientState of clients) {
    sendMessage(clientState.ws, message);
  }
};

const broadcastBall = (matchId, payload) => {
  if (!bus.publish({ kind: "ball", matchId, payload })) localBall(matchId, payload);
};
const broadcastMessage = (matchId, payload) => {
  if (!bus.publish({ kind: "message", matchId, payload })) localMessage(matchId, payload);
};
const initBus = () =>
  bus.init(({ kind, matchId, payload }) => (kind === "ball" ? localBall : localMessage)(matchId, payload));

module.exports = {
  initBus,
  attachWebSocketServer,
  broadcastBall,
  broadcastMessage,
  closeWebSocketServer,
};