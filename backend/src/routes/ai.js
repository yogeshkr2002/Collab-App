const express = require("express");
const aiController = require("../controllers/aiController");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

router.use(authMiddleware);

router.get("/status", aiController.getStatus);
router.post("/rooms/:id/summarize", aiController.summarizeChat);
router.post("/rooms/:id/insights", aiController.getChatInsights);

module.exports = router;
