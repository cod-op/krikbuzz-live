
const corsOptions = {
  origin: (process.env.CLIENT_URL || "http://localhost:5173").split(","),

  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],

  allowedHeaders: ["Content-Type", "Authorization"],

  credentials: true,
};

module.exports = corsOptions;
