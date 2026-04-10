const { PrismaClient } = require("@prisma/client");
const queueService = require("../config/queue");
const prisma = new PrismaClient();

class RoomService {
  async createRoom(name, userId) {
    // Create room
    const room = await prisma.room.create({
      data: {
        name,
        createdBy: userId,
      },
    });

    // Add creator as participant
    await prisma.participant.create({
      data: {
        userId,
        roomId: room.id,
      },
    });

    return room;
  }

  async joinRoom(roomId, userId) {
    // Check if room exists
    const room = await prisma.room.findUnique({
      where: { id: roomId },
    });

    if (!room) {
      throw new Error("Room not found");
    }

    // Check if user is already a participant
    const existingParticipant = await prisma.participant.findUnique({
      where: {
        userId_roomId: {
          userId,
          roomId,
        },
      },
    });

    if (existingParticipant) {
      throw new Error("User is already a participant in this room");
    }

    // Add user as participant
    const participant = await prisma.participant.create({
      data: {
        userId,
        roomId,
      },
    });

    // Queue notification job
    await queueService.addNotificationJob({
      type: "room-joined",
      userId,
      roomId,
      data: {
        roomName: room.name,
        joinedAt: participant.id, // Using ID as timestamp proxy
      },
    });

    return participant;
  }

  async getAllRooms() {
    const rooms = await prisma.room.findMany({
      include: {
        creator: {
          select: {
            id: true,
            email: true,
          },
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            participants: true,
            messages: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return rooms;
  }

  async getRoomMessages(roomId, limit = 100) {
    return await prisma.message.findMany({
      where: { roomId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
      take: limit,
    });
  }

  async getRoomById(roomId) {
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
          },
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
              },
            },
          },
        },
        messages: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!room) {
      throw new Error("Room not found");
    }

    return room;
  }

  async isUserInRoom(roomId, userId) {
    const participant = await prisma.participant.findUnique({
      where: {
        userId_roomId: {
          userId,
          roomId,
        },
      },
    });

    return !!participant;
  }
}

module.exports = new RoomService();
