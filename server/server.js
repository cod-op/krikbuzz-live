require("dotenv").config();

const http = require("http");
const app = require("./app");
const connectDB = require("./config/db");
const {
  attachWebSocketServer,
  closeWebSocketServer,
  initBus,
} = require("./sockets/wsHub");
const {
  initializeDemoMatch,
  startSimulator,
  stopSimulator,
} = require("./services/simulatorservice");

const validateEnv = require("./config/env");
const User = require("./models/User");

// First admin comes from env; public signup only creates fans.
const seedAdmin = async () => {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) return;
  if (await User.exists({ email: email.toLowerCase() })) return;
  await User.create({ name: "Admin", email, password, role: "admin" });
};

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // 1. Connect MongoDB
    validateEnv();
    await connectDB();
    await seedAdmin();
    await initBus();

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