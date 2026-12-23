const express = require("express");
const cors = require("cors");
const corsOptions = require("./config/corsOptions");
const authRoutes = require("./routes/authroutes");
const matchRoutes = require("./routes/matchroutes");
const predictionRoutes = require("./routes/predictionroutes");
const chatRoutes = require("./routes/chatroutes");
const askRoutes = require("./routes/askroutes");
const {
  notFound,
  errorHandler,
} = require("./middleware/errormiddleware");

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

module.exports = app;