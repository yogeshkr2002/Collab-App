const aiService = require("../services/aiService");
const roomService = require("../services/roomService");
const { ValidationError, AuthorizationError, NotFoundError } = require("../utils/errors");

class AIController {
  async getStatus(req, res, next) {
    try {
      const status = await aiService.getStatus();

      res.json({
        available: status.available,
        message: status.message,
      });
    } catch (error) {
      next(error);
    }
  }

  async summarizeChat(req, res, next) {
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

      const room = await roomService.getRoomById(roomId);
      if (!room) {
        throw new NotFoundError("Room");
      }

      const messages = await roomService.getRoomMessages(roomId, 100);
      if (!messages || messages.length === 0) {
        throw new ValidationError("No messages to summarize");
      }

      const summaryResult = await aiService.summarizeChat(messages, room.name);

      res.json({
        success: true,
        roomId,
        roomName: room.name,
        summary: summaryResult.summary,
        messageCount: messages.length,
        generatedAt: summaryResult.generatedAt,
      });
    } catch (error) {
      next(error);
    }
  }

  async getChatInsights(req, res, next) {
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

      const room = await roomService.getRoomById(roomId);
      if (!room) {
        throw new NotFoundError("Room");
      }

      const messages = await roomService.getRoomMessages(roomId, 100);
      if (!messages || messages.length < 5) {
        throw new ValidationError("Need at least 5 messages to generate insights");
      }

      const insightsResult = await aiService.getChatInsights(messages, room.name);

      res.json({
        success: true,
        roomId,
        roomName: room.name,
        insights: insightsResult.insights,
        messageCount: messages.length,
        generatedAt: insightsResult.generatedAt,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AIController();
