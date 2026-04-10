const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();
// Initialize Redis (optional - server will work without it)
const redisService = require("./src/config/redis");
redisService.connect().catch((err) => {
  console.log(
    "⚠️  Redis initialization failed, but server will continue without Redis features",
  );
});

// Initialize Queue Service (optional)
const queueService = require("./src/config/queue");
queueService.init().catch((err) => {
  console.log(
    "⚠️  Queue service initialization failed, but server will continue",
  );
});

// Initialize Workers (optional)
try {
  require("./src/workers/messageProcessingWorker");
  require("./src/workers/notificationWorker");
  require("./src/workers/emailWorker");
} catch (error) {
  console.log(
    "⚠️  Some workers failed to initialize, but server will continue",
  );
}

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Import socket handlers
const socketHandlers = require("./src/sockets/socketHandlers");
socketHandlers(io);

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP, please try again later.",
});
app.use(limiter);

// CORS
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  }),
);

// Body parsing
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({ status: "OK", message: "Server is running" });
});

// Routes will be added here
const authRoutes = require("./src/routes/auth");
app.use("/api/auth", authRoutes);

const roomRoutes = require("./src/routes/rooms");
app.use("/api/rooms", roomRoutes);
const aiRoutes = require("./src/routes/ai");
app.use("/api/ai", aiRoutes);
const queueRoutes = require("./src/routes/queue");
app.use("/api/queue", queueRoutes);

// Global error handling middleware
app.use((err, req, res, next) => {
  console.error("Global error handler:", err);

  // Handle different types of errors
  if (err.name === "ValidationError") {
    return res.status(400).json({
      error: "Validation Error",
      message: err.message,
      details: err.errors,
    });
  }

  if (err.name === "UnauthorizedError") {
    return res.status(401).json({
      error: "Unauthorized",
      message: "Invalid or expired token",
    });
  }

  if (err.code === "P2002") {
    return res.status(409).json({
      error: "Conflict",
      message: "Resource already exists",
    });
  }

  // Default error response
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || "Internal Server Error";

  res.status(statusCode).json({
    error: statusCode >= 500 ? "Internal Server Error" : "Bad Request",
    message: statusCode >= 500 ? "Something went wrong" : message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: "Not Found",
    message: `Route ${req.method} ${req.path} not found`,
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down gracefully");

  await queueService.close();
  await redisService.disconnect();

  server.close(() => {
    console.log("Server closed");
    process.exit(0);
  });
});

process.on("SIGINT", async () => {
  console.log("SIGINT received, shutting down gracefully");

  await queueService.close();
  await redisService.disconnect();

  server.close(() => {
    console.log("Server closed");
    process.exit(0);
  });
});
