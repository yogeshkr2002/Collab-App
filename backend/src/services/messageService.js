const { PrismaClient } = require("@prisma/client");
const redisService = require("../config/redis");
const queueService = require("../config/queue");

const prisma = new PrismaClient();

class MessageService {
  async createMessage(content, userId, roomId) {
    // Verify user is in room
    const participant = await prisma.participant.findUnique({
      where: {
        userId_roomId: {
          userId,
          roomId,
        },
      },
    });

    if (!participant) {
      throw new Error("User is not a participant in this room");
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        content,
        userId,
        roomId,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    // Cache the message in Redis (optional)
    await redisService.cacheMessage(roomId, message);

    // Queue message processing job (optional - skips if Redis not available)
    try {
      await queueService.addMessageProcessingJob({
        messageId: message.id,
        roomId,
        userId,
        content,
      });
    } catch (error) {
      // Silently skip if queue service is not available
      console.log(
        "⚠️  Message processing job skipped (queue service not available)",
      );
    }

    return message;
  }

  async getRoomMessages(roomId, limit = 50, offset = 0) {
    // For recent messages (offset = 0), try cache first
    if (offset === 0) {
      const cachedMessages = await redisService.getCachedMessages(
        roomId,
        limit,
      );
      if (cachedMessages && cachedMessages.length >= limit) {
        return cachedMessages;
      }
    }

    // Fallback to database
    const messages = await prisma.message.findMany({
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
        createdAt: "desc",
      },
      take: limit,
      skip: offset,
    });

    return messages.reverse(); // Return in chronological order
  }
}

module.exports = new MessageService();
