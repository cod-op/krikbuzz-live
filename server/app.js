import express from "express";
import cors from "cors";

import corsOptions from "./config/corsOptions.js";

import authRoutes from "./routes/auth.routes.js";
import matchRoutes from "./routes/match.routes.js";
import predictionRoutes from "./routes/prediction.routes.js";
import chatRoutes from "./routes/chat.routes.js";
import askRoutes from "./routes/ask.routes.js";

import {
  notFound,
  errorHandler,
} from "./middleware/error.middleware.js";

const app = express();

// CORS
app.use(cors(corsOptions));

// JSON body parser
app.use(express.json({ limit: "1mb" }));

// URL encoded data
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

// Authentication APIs
app.use("/api/auth", authRoutes);

// Match APIs
app.use("/api/matches", matchRoutes);

// Prediction APIs
app.use("/api/matches", predictionRoutes);

// Chat APIs
app.use("/api/matches", chatRoutes);

// Ask Match API
app.use("/api/matches", askRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

export default app;