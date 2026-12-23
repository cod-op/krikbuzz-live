const { WebSocketServer, WebSocket } = require("ws");
const { URL } = require("url");
const Match = require("../models/Match");
const Ball = require("../models/Ball");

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

    const clientState = {
      ws,
      replaying: true,
      lastSentSeq: since,
      pendingLive: new Map(),
    };

    try {
      const match = await Match.findOne({ matchId });

      if (!match) {
        ws.close(1008, "Match not found");
        return;
      }

      // Register before reading history.
      // New live balls will be buffered during replay.
      const clients = getMatchClients(matchId);
      clients.add(clientState);

      ws.on("close", () => {
        clients.delete(clientState);

        if (clients.size === 0) {
          matchClients.delete(matchId);
        }
      });

      ws.on("error", (error) => {
        console.error("WebSocket error:", error.message);
      });

      // Fetch all missed balls in sequence order.
      const missedBalls = await Ball.find({
        matchId: match._id,
        seq: { $gt: since },
      })
        .sort({ seq: 1 })
        .lean();

      // Send replay first.
      for (const ball of missedBalls) {
        if (ws.readyState !== WebSocket.OPEN) break;

        const message = {
          type: "ball",
          ...ball,
        };

        sendMessage(ws, message);
        clientState.lastSentSeq = ball.seq;
      }

      // Send live balls received during replay.
      const bufferedBalls = [
        ...clientState.pendingLive.values(),
      ].sort((a, b) => a.seq - b.seq);

      for (const ball of bufferedBalls) {
        if (ws.readyState !== WebSocket.OPEN) break;

        if (ball.seq <= clientState.lastSentSeq) continue;

        sendMessage(ws, ball);
        clientState.lastSentSeq = ball.seq;
      }

      clientState.pendingLive.clear();
      clientState.replaying = false;

      sendMessage(ws, {
        type: "connected",
        matchId,
        lastSeq: clientState.lastSentSeq,
      });
    } catch (error) {
      console.error("WebSocket connection failed:", error);

      if (ws.readyState === WebSocket.OPEN) {
        ws.close(1011, "Connection failed");
      }
    }
  });

  console.log("WebSocket server attached at /ws");

  return webSocketServer;
};

// Broadcast a newly saved ball to every connected fan.
const broadcastBall = (matchId, ball) => {
  const clients = matchClients.get(matchId);

  if (!clients || clients.size === 0) return;

  const message = {
    type: "ball",
    ...ball,
  };

  for (const clientState of clients) {
    const { ws } = clientState;

    if (ws.readyState !== WebSocket.OPEN) continue;

    // Buffer while replay is in progress.
    if (clientState.replaying) {
      if (ball.seq > clientState.lastSentSeq) {
        clientState.pendingLive.set(ball.seq, message);
      }

      continue;
    }

    // Prevent duplicate or old events.
    if (ball.seq <= clientState.lastSentSeq) continue;

    sendMessage(ws, message);
    clientState.lastSentSeq = ball.seq;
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

const broadcastMessage = (matchId, message) => {
  const clients = matchClients.get(matchId);

  if (!clients) return;

  for (const clientState of clients) {
    sendMessage(clientState.ws, message);
  }
};

module.exports = {
  attachWebSocketServer,
  broadcastBall,
  broadcastMessage,
  closeWebSocketServer,
};