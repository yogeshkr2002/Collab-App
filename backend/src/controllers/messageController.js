const messageService = require("../services/messageService");
const roomService = require("../services/roomService");
const redisService = require("../config/redis");
const { ValidationError, AuthorizationError } = require("../utils/errors");

class MessageController {
  async sendMessage(req, res, next) {
    try {
      const { id: roomId } = req.params;
      const { content } = req.body;
      const userId = req.user.id;

      if (!roomId) {
        throw new ValidationError("Room ID is required");
      }

      if (!content || content.trim().length === 0) {
        throw new ValidationError("Message content is required");
      }

      if (content.trim().length > 1000) {
        throw new ValidationError("Message content must be less than 1000 characters");
      }

      const isParticipant = await roomService.isUserInRoom(roomId, userId);
      if (!isParticipant) {
        throw new AuthorizationError("Access denied. You are not a participant in this room.");
      }

      const rateLimitAllowed = await redisService.checkMessageRateLimit(userId, roomId);
      if (!rateLimitAllowed) {
        const remaining = await redisService.getRemainingMessages(userId, roomId);
        return res.status(429).json({
          error: "Rate limit exceeded",
          message: `You can send up to 10 messages per minute per room. ${remaining} messages remaining.`,
          retryAfter: 60,
        });
      }

      const message = await messageService.createMessage(content.trim(), userId, roomId);

      res.status(201).json({
        message: "Message sent successfully",
        data: {
          id: message.id,
          content: message.content,
          userId: message.userId,
          roomId: message.roomId,
          createdAt: message.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getRoomMessages(req, res, next) {
    try {
      const { id: roomId } = req.params;
      const userId = req.user.id;
      const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
      const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

      if (!roomId) {
        throw new ValidationError("Room ID is required");
      }

      const isParticipant = await roomService.isUserInRoom(roomId, userId);
      if (!isParticipant) {
        throw new AuthorizationError("Access denied. You are not a participant in this room.");
      }

      const messages = await messageService.getRoomMessages(roomId, userId, limit, offset);

      res.json({
        messages: messages.map((msg) => ({
          id: msg.id,
          content: msg.content,
          userId: msg.userId,
          user: {
            id: msg.user.id,
            email: msg.user.email,
          },
          roomId: msg.roomId,
          createdAt: msg.createdAt,
        })),
        pagination: {
          limit,
          offset,
          hasMore: messages.length === limit,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getRateLimitStatus(req, res, next) {
    try {
      const { id: roomId } = req.params;
      const userId = req.user.id;

      if (!roomId) {
        throw new ValidationError("Room ID is required");
      }

      const isParticipant = await roomService.isUserInRoom(roomId, userId);
      if (!isParticipant) {
        throw new AuthorizationError("Access denied. You are not a participant in this room.");
      }

      const remaining = await redisService.getRemainingMessages(userId, roomId);

      res.json({
        remaining: remaining === null ? 10 : remaining,
        limit: 10,
        windowSeconds: 60,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new MessageController();
