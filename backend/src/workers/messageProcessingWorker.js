const { Worker } = require("bullmq");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const messageProcessingWorker = new Worker(
  "message-processing",
  async (job) => {
    const { messageId, roomId, userId, content } = job.data;

    console.log(`Processing message ${messageId} in room ${roomId}`);

    try {
      // Example processing: analyze message content
      const analysis = {
        wordCount: content.split(" ").length,
        hasLinks: content.includes("http"),
        sentiment: analyzeSentiment(content), // Placeholder
        timestamp: new Date(),
      };

      // Store analysis results (could be in a separate table)
      console.log(`Message analysis for ${messageId}:`, analysis);

      // Example: Update message with processing status
      await prisma.message.update({
        where: { id: messageId },
        data: {
          // Could add a processedAt field or status
        },
      });

      // Example: Trigger additional jobs
      if (analysis.hasLinks) {
        // Could queue a link validation job
        console.log(`Message ${messageId} contains links - could validate`);
      }

      return { success: true, analysis };
    } catch (error) {
      console.error(`Message processing failed for ${messageId}:`, error);
      throw error;
    }
  },
  {
    connection: {
      url: process.env.REDIS_URL || "redis://localhost:6379",
    },
    concurrency: 5, // Process up to 5 messages simultaneously
  },
);

// Event handlers
messageProcessingWorker.on("completed", (job) => {
  console.log(`Message processing job ${job.id} completed`);
});

messageProcessingWorker.on("failed", (job, err) => {
  console.error(`Message processing job ${job.id} failed:`, err.message);
});

function analyzeSentiment(text) {
  // Simple sentiment analysis placeholder
  const positiveWords = ["good", "great", "awesome", "excellent", "love"];
  const negativeWords = ["bad", "terrible", "hate", "awful", "worst"];

  const lowerText = text.toLowerCase();
  const positiveCount = positiveWords.filter((word) =>
    lowerText.includes(word),
  ).length;
  const negativeCount = negativeWords.filter((word) =>
    lowerText.includes(word),
  ).length;

  if (positiveCount > negativeCount) return "positive";
  if (negativeCount > positiveCount) return "negative";
  return "neutral";
}

module.exports = messageProcessingWorker;
