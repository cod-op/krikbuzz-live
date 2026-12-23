
const requiredEnv = [
  "PORT",
  "MONGO_URI",
  "JWT_SECRET",
];

const validateEnv = () => {
  const missing = requiredEnv.filter(
    (key) => !process.env[key]
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables: ${missing.join(", ")}`
    );
  }

  if (process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters");
  }

  console.log("Environment variables validated successfully");
};

module.exports = validateEnv;
