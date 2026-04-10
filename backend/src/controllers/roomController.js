const roomService = require("../services/roomService");
const {
  ValidationError,
  NotFoundError,
  AuthorizationError,
  ConflictError,
} = require("../utils/errors");

class RoomController {
  async getAllRooms(req, res, next) {
    try {
      const rooms = await roomService.getAllRooms();
      const userId = req.user.id;

      res.json({
        rooms: rooms.map((room) => ({
          id: room.id,
          name: room.name,
          createdBy: room.createdBy,
          createdAt: room.createdAt,
          creator: room.creator,
          participantCount: room._count?.participants || 0,
          messageCount: room._count?.messages || 0,
          isParticipant: room.participants.some((participant) => participant.userId === userId),
        })),
      });
    } catch (error) {
      next(error);
    }
  }

  async createRoom(req, res, next) {
    try {
      const { name } = req.body;
      const userId = req.user.id;

      if (!name || name.trim().length === 0) {
        throw new ValidationError("Room name is required");
      }

      if (name.trim().length > 100) {
        throw new ValidationError("Room name must be less than 100 characters");
      }

      const room = await roomService.createRoom(name.trim(), userId);

      res.status(201).json({
        message: "Room created successfully",
        room: {
          id: room.id,
          name: room.name,
          createdBy: room.createdBy,
          createdAt: room.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async joinRoom(req, res, next) {
    try {
      const { id: roomId } = req.params;
      const userId = req.user.id;

      if (!roomId) {
        throw new ValidationError("Room ID is required");
      }

      const participant = await roomService.joinRoom(roomId, userId);

      res.json({
        message: "Joined room successfully",
        participant: {
          id: participant.id,
          userId: participant.userId,
          roomId: participant.roomId,
        },
      });
    } catch (error) {
      if (error.message === "Room not found") {
        return next(new NotFoundError("Room"));
      }

      if (error.message === "User is already a participant in this room") {
        return next(new ConflictError(error.message));
      }

      next(error);
    }
  }

  async getRoom(req, res, next) {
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

      res.json({
        room: {
          id: room.id,
          name: room.name,
          createdBy: room.createdBy,
          createdAt: room.createdAt,
          participants: room.participants.map((p) => ({
            id: p.user.id,
            email: p.user.email,
            joinedAt: p.joinedAt,
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new RoomController();
