const path = require("path");
const express = require("express");
const cors = require("cors");
const corsOptions = require("./config/corsOptions");
const authRoutes = require("./routes/authroutes");
const matchRoutes = require("./routes/matchroutes");
const predictionRoutes = require("./routes/predictionroutes");
const chatRoutes = require("./routes/chatroutes");
const askRoutes = require("./routes/askroutes");
const { router: pushRoutes } = require("./services/pushservice");
const {
  notFound,
  errorHandler,
} = require("./middleware/errormiddleware");

const app = express();

app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", predictionRoutes);
app.use("/api/matches", chatRoutes);
app.use("/api/matches", askRoutes);
app.use("/api/push", pushRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
