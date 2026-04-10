const { Queue, Worker } = require("bullmq");
const redisService = require("./redis");

class QueueService {
  constructor() {
    this.queues = {};
    this.workers = {};
  }

  // Initialize queues
  async init() {
    try {
      // Message processing queue
      this.queues.messageProcessing = new Queue("message-processing", {
        connection: {
          url: process.env.REDIS_URL || "redis://localhost:6379",
        },
        defaultJobOptions: {
          removeOnComplete: 100,
          removeOnFail: 50,
          attempts: 3,
          backoff: {
            type: "exponential",
            delay: 2000,
          },
        },
      });

      // Notification queue
      this.queues.notifications = new Queue("notifications", {
        connection: {
          url: process.env.REDIS_URL || "redis://localhost:6379",
        },
        defaultJobOptions: {
          removeOnComplete: 100,
          removeOnFail: 50,
          attempts: 3,
          backoff: {
            type: "exponential",
            delay: 2000,
          },
        },
      });

      // Email queue
      this.queues.email = new Queue("email", {
        connection: {
          url: process.env.REDIS_URL || "redis://localhost:6379",
        },
        defaultJobOptions: {
          removeOnComplete: 50,
          removeOnFail: 20,
          attempts: 5,
          backoff: {
            type: "exponential",
            delay: 5000,
          },
        },
      });

      console.log("✅ BullMQ queues initialized");
    } catch (error) {
      console.log(
        "⚠️  BullMQ queues failed to initialize (Redis not available)",
      );
      console.log("   Background job processing will be disabled");
      this.queues = {}; // Ensure queues object exists but empty
    }
  }

  // Add message processing job
  async addMessageProcessingJob(messageData) {
    if (!this.queues.messageProcessing) {
      console.log("⚠️  Message processing job skipped (Redis not available)");
      return null;
    }
    return await this.queues.messageProcessing.add(
      "process-message",
      messageData,
      {
        priority: 1, // High priority for real-time messages
      },
    );
  }

  // Add notification job
  async addNotificationJob(notificationData) {
    if (!this.queues.notifications) {
      console.log("⚠️  Notification job skipped (Redis not available)");
      return null;
    }
    return await this.queues.notifications.add(
      "send-notification",
      notificationData,
      {
        priority: 2, // Medium priority
      },
    );
  }

  // Add email job
  async addEmailJob(emailData) {
    if (!this.queues.email) {
      console.log("⚠️  Email job skipped (Redis not available)");
      return null;
    }
    return await this.queues.email.add("send-email", emailData, {
      priority: 3, // Lower priority for emails
      delay: 1000, // Small delay to batch emails
    });
  }

  // Get queue stats
  async getQueueStats(queueName) {
    const queue = this.queues[queueName];
    if (!queue) return null;

    const [waiting, active, completed, failed, delayed] = await Promise.all([
      queue.getWaiting(),
      queue.getActive(),
      queue.getCompleted(),
      queue.getFailed(),
      queue.getDelayed(),
    ]);

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
    };
  }

  // Graceful shutdown
  async close() {
    for (const [name, queue] of Object.entries(this.queues)) {
      await queue.close();
      console.log(`Queue ${name} closed`);
    }

    for (const [name, worker] of Object.entries(this.workers)) {
      await worker.close();
      console.log(`Worker ${name} closed`);
    }
  }
}

module.exports = new QueueService();
