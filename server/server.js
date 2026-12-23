import dotenv from "dotenv";
dotenv.config();

import http from "http";

import app from "./app.js";
import connectDB from "./config/db.js";

import {
  attachWebSocketServer,
  closeWebSocketServer,
} from "./sockets/wsHub.js";

import {
  initializeDemoMatch,
  startSimulator,
  stopSimulator,
} from "./services/simulator.service.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // 1. Connect MongoDB
    await connectDB();

    // 2. Create HTTP server
    const httpServer = http.createServer(app);

    // 3. Attach native WebSocket server
    attachWebSocketServer(httpServer);

    // 4. Start HTTP server
    httpServer.listen(PORT, async () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`API: http://localhost:${PORT}/api`);
      console.log(`WebSocket: ws://localhost:${PORT}/ws`);

      try {
        // 5. Create demo match if it does not exist
        await initializeDemoMatch();

        // 6. Start automatic ball simulator
        startSimulator();

        console.log("Krikbuzz Live simulator started");
      } catch (error) {
        console.error("Simulator startup failed:", error);
      }
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      console.log(`${signal} received. Shutting down...`);

      stopSimulator();

      await closeWebSocketServer();

      httpServer.close(async () => {
        console.log("HTTP server closed");
        process.exit(0);
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();