const jwt = require("jsonwebtoken");
const roomService = require("../services/roomService");
const messageService = require("../services/messageService");
const redisService = require("../config/redis");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const socketHandlers = (io) => {
  // Middleware to authenticate socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error("Authentication token required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          email: true,
        },
      });

      if (!user) {
        return next(new Error("User not found"));
      }

      socket.user = user;
      next();
    } catch (error) {
      console.error("Socket auth error:", error);
      next(new Error("Authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`User ${socket.user.email} connected with socket ${socket.id}`);

    // Join room event
    socket.on("join-room", async (roomId) => {
      try {
        // Verify user is participant
        const isParticipant = await roomService.isUserInRoom(
          roomId,
          socket.user.id,
        );

        if (!isParticipant) {
          socket.emit("error", {
            message: "You are not a participant in this room",
          });
          return;
        }

        // Join socket room
        socket.join(roomId);
        console.log(`User ${socket.user.email} joined room ${roomId}`);

        // Send recent messages
        const messages = await messageService.getRoomMessages(roomId, 50);
        socket.emit("room-messages", messages);

        // Notify others in room
        socket.to(roomId).emit("user-joined", {
          user: socket.user,
          message: `${socket.user.email} joined the room`,
        });
      } catch (error) {
        console.error("Join room error:", error);
        socket.emit("error", { message: "Failed to join room" });
      }
    });

    // Leave room event
    socket.on("leave-room", (roomId) => {
      socket.leave(roomId);
      console.log(`User ${socket.user.email} left room ${roomId}`);

      socket.to(roomId).emit("user-left", {
        user: socket.user,
        message: `${socket.user.email} left the room`,
      });
    });

    // Send message event
    socket.on("send-message", async (data) => {
      try {
        const { roomId, content } = data;

        if (!content || content.trim().length === 0) {
          socket.emit("error", { message: "Message content is required" });
          return;
        }

        // Check rate limit
        const rateLimitAllowed = await redisService.checkMessageRateLimit(
          socket.user.id,
          roomId,
        );
        if (!rateLimitAllowed) {
          socket.emit("error", {
            message:
              "Rate limit exceeded. You can send up to 10 messages per minute per room.",
          });
          return;
        }

        // Create message in database
        const message = await messageService.createMessage(
          content.trim(),
          socket.user.id,
          roomId,
        );

        // Broadcast to room
        io.to(roomId).emit("new-message", message);
      } catch (error) {
        console.error("Send message error:", error);
        socket.emit("error", {
          message: error.message || "Failed to send message",
        });
      }
    });

    // Typing indicator
    socket.on("typing-start", (roomId) => {
      socket.to(roomId).emit("user-typing", {
        user: socket.user,
        isTyping: true,
      });
    });

    socket.on("typing-stop", (roomId) => {
      socket.to(roomId).emit("user-typing", {
        user: socket.user,
        isTyping: false,
      });
    });

    // Get rate limit status
    socket.on("get-rate-limit", async (roomId) => {
      try {
        const remaining = await redisService.getRemainingMessages(
          socket.user.id,
          roomId,
        );
        socket.emit("rate-limit-status", {
          remaining,
          limit: 10,
          windowSeconds: 60,
        });
      } catch (error) {
        console.error("Get rate limit status error:", error);
        socket.emit("error", { message: "Failed to get rate limit status" });
      }
    });
  });
};

module.exports = socketHandlers;
