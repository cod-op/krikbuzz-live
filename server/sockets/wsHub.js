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

const createScoreboardState = (match) => ({
  currentInnings: match.currentInnings,
  lastBallSeq: 0,
  innings: match.innings.map((innings) => ({
    inningsNumber: innings.inningsNumber,
    battingTeam: innings.battingTeam,
    bowlingTeam: innings.bowlingTeam,
    striker: "",
    nonStriker: "",
    currentBowler: "",
    bowlerOver: -1,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: 0,
    status: innings.status,
  })),
});

const applyBallToScoreboard = (scoreboard, ball) => {
  let innings = scoreboard.innings.find(
    (item) => item.inningsNumber === ball.innings
  );
  if (!innings) {
    innings = {
      inningsNumber: ball.innings,
      battingTeam: "",
      bowlingTeam: "",
      striker: "",
      nonStriker: "",
      currentBowler: "",
      bowlerOver: -1,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      extras: 0,
      status: "completed",
    };
    scoreboard.innings.push(innings);
  }

  innings.runs += ball.totalScore;
  innings.wickets += ball.isWicket ? 1 : 0;
  innings.legalBalls += ball.isLegal ? 1 : 0;
  innings.extras += ball.extras;
  innings.striker = ball.batsman || innings.striker;
  innings.currentBowler = ball.bowler || innings.currentBowler;
  innings.bowlerOver = ball.over;
  scoreboard.lastBallSeq = ball.seq;
};

const ballEvent = (ball, scoreboard) => {
  const { scoreboard: storedScoreboard, ...ballData } = ball;
  return {
    type: "ball",
    seq: ball.seq,
    ball: ballData,
    scoreboard: storedScoreboard || scoreboard,
  };
};

const flushPendingBalls = (clientState) => {
  while (clientState.ws.readyState === WebSocket.OPEN) {
    const nextSeq = clientState.lastSentSeq + 1;
    const message = clientState.pendingLive.get(nextSeq);
    if (!message) return;
    sendMessage(clientState.ws, message);
    clientState.pendingLive.delete(nextSeq);
    clientState.lastSentSeq = nextSeq;
  }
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
      const [ballsBeforeReplay, missedBalls] = await Promise.all([
        Ball.find({
          matchId: match._id,
          seq: { $lte: since },
        })
          .sort({ seq: 1 })
          .lean(),
        Ball.find({
        matchId: match._id,
        seq: { $gt: since },
        })
        .sort({ seq: 1 })
        .lean(),
      ]);

      const scoreboardState = createScoreboardState(match);
      for (const ball of ballsBeforeReplay) {
        applyBallToScoreboard(scoreboardState, ball);
      }

      // Send replay first.
      for (const ball of missedBalls) {
        if (ws.readyState !== WebSocket.OPEN) break;
        applyBallToScoreboard(scoreboardState, ball);
        sendMessage(ws, ballEvent(ball, scoreboardState));
        clientState.lastSentSeq = ball.seq;
      }

      // Events already covered by the history query may have arrived live too.
      for (const seq of clientState.pendingLive.keys()) {
        if (seq <= clientState.lastSentSeq) clientState.pendingLive.delete(seq);
      }

      clientState.replaying = false;
      flushPendingBalls(clientState);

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

  for (const clientState of clients) {
    const { ws } = clientState;

    if (ws.readyState !== WebSocket.OPEN) continue;

    const message = ballEvent(ball.ball, ball.scoreboard);

    if (message.seq <= clientState.lastSentSeq) continue;
    clientState.pendingLive.set(message.seq, message);
    if (!clientState.replaying) flushPendingBalls(clientState);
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