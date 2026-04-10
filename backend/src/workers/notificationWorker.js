const { Worker } = require("bullmq");

const notificationWorker = new Worker(
  "notifications",
  async (job) => {
    const { type, userId, roomId, message, data } = job.data;

    console.log(`Processing notification: ${type} for user ${userId}`);

    try {
      switch (type) {
        case "room-joined":
          await sendRoomJoinedNotification(userId, roomId, data);
          break;

        case "mention":
          await sendMentionNotification(userId, roomId, message, data);
          break;

        case "room-activity":
          await sendRoomActivityNotification(userId, roomId, data);
          break;

        default:
          console.log(`Unknown notification type: ${type}`);
      }

      return { success: true, type, userId };
    } catch (error) {
      console.error(
        `Notification processing failed for user ${userId}:`,
        error,
      );
      throw error;
    }
  },
  {
    connection: {
      url: process.env.REDIS_URL || "redis://localhost:6379",
    },
    concurrency: 10, // Higher concurrency for notifications
  },
);

// Notification handlers
async function sendRoomJoinedNotification(userId, roomId, data) {
  // In a real app, this might:
  // - Send push notification
  // - Update user's notification preferences
  // - Log activity

  console.log(`User ${userId} joined room ${roomId}`);
  console.log("Notification data:", data);

  // Simulate sending notification
  // await pushNotificationService.send(userId, {
  //   title: 'Joined Room',
  //   body: `You joined ${data.roomName}`,
  //   data: { roomId, type: 'room-joined' }
  // });
}

async function sendMentionNotification(userId, roomId, message, data) {
  console.log(`User ${userId} was mentioned in room ${roomId}`);
  console.log("Mention data:", { message, data });

  // Simulate mention notification
  // await pushNotificationService.send(userId, {
  //   title: 'You were mentioned',
  //   body: `${data.mentioner} mentioned you in ${data.roomName}`,
  //   data: { roomId, messageId: data.messageId, type: 'mention' }
  // });
}

async function sendRoomActivityNotification(userId, roomId, data) {
  console.log(
    `Room activity notification for user ${userId} in room ${roomId}`,
  );
  console.log("Activity data:", data);

  // Could be for high activity periods, new participants, etc.
}

// Event handlers
notificationWorker.on("completed", (job) => {
  console.log(`Notification job ${job.id} completed`);
});

notificationWorker.on("failed", (job, err) => {
  console.error(`Notification job ${job.id} failed:`, err.message);
});

module.exports = notificationWorker;
