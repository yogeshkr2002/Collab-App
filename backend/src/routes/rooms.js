const express = require("express");
const roomController = require("../controllers/roomController");
const messageController = require("../controllers/messageController");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// All room routes require authentication
router.use(authMiddleware);

// GET /api/rooms - Get all rooms
router.get("/", roomController.getAllRooms);

// POST /api/rooms - Create a new room
router.post("/", roomController.createRoom);

// GET /api/rooms/:id - Get a specific room (only if user is participant)
router.get("/:id", roomController.getRoom);

// POST /api/rooms/:id/join - Join a room
router.post("/:id/join", roomController.joinRoom);

// POST /api/rooms/:id/messages - Send a message to a room
router.post("/:id/messages", messageController.sendMessage);

// GET /api/rooms/:id/messages - Get messages from a room
router.get("/:id/messages", messageController.getRoomMessages);
// GET /api/rooms/:id/rate-limit - Get rate limit status for user in room
router.get("/:id/rate-limit", messageController.getRateLimitStatus);
module.exports = router;
