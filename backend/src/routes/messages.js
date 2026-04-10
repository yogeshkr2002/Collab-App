const express = require("express");
const messageController = require("../controllers/messageController");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// All message routes require authentication
router.use(authMiddleware);

// POST /api/rooms/:id/messages - Send a message to a room
router.post("/:id/messages", messageController.sendMessage);

// GET /api/rooms/:id/messages - Get messages from a room
router.get("/:id/messages", messageController.getRoomMessages);

module.exports = router;
