const express = require("express");
const queueService = require("../config/queue");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// All queue routes require authentication
router.use(authMiddleware);

// GET /api/queue/stats - Get queue statistics
router.get("/stats", async (req, res) => {
  try {
    const stats = {};

    for (const queueName of ["messageProcessing", "notifications", "email"]) {
      stats[queueName] = await queueService.getQueueStats(queueName);
    }

    res.json({
      queues: stats,
    });
  } catch (error) {
    console.error("Get queue stats error:", error);
    res.status(500).json({
      error: "Failed to get queue statistics",
    });
  }
});

module.exports = router;
