const { createClient } = require("redis");

class RedisService {
  constructor() {
    this.client = null;
    this.isConnected = false;
  }

  async connect() {
    try {
      this.client = createClient({
        url: process.env.REDIS_URL || "redis://localhost:6379",
      });

      this.client.on("error", (err) => {
        // Only log Redis errors in development, and don't spam logs
        if (process.env.NODE_ENV === "development") {
          console.error("Redis Client Error:", err.message);
        }
        this.isConnected = false;
      });

      this.client.on("connect", () => {
        console.log("✅ Connected to Redis");
        this.isConnected = true;
      });

      this.client.on("disconnect", () => {
        console.log("❌ Disconnected from Redis");
        this.isConnected = false;
      });

      await this.client.connect();
    } catch (error) {
      console.log(
        "⚠️  Redis not available. Running without caching and rate limiting.",
      );
      console.log(
        "   To enable Redis features, install and start Redis server.",
      );
      this.isConnected = false;
      // Don't throw error - let the server continue without Redis
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.disconnect();
      this.isConnected = false;
    }
  }

  // Cache recent messages for a room (last 100 messages)
  async cacheMessage(roomId, message) {
    if (!this.isConnected) return;

    try {
      const key = `room:${roomId}:messages`;
      const messageData = JSON.stringify(message);

      // Add to list (keep only last 100)
      await this.client.lPush(key, messageData);
      await this.client.lTrim(key, 0, 99); // Keep only first 100 items

      // Set expiration (24 hours)
      await this.client.expire(key, 24 * 60 * 60);
    } catch (error) {
      console.error("Redis cache message error:", error);
    }
  }

  // Get cached messages for a room
  async getCachedMessages(roomId, limit = 50) {
    if (!this.isConnected) return null;

    try {
      const key = `room:${roomId}:messages`;
      const messages = await this.client.lRange(key, 0, limit - 1);

      if (messages.length === 0) return null;

      // Parse JSON and reverse to get chronological order
      return messages.map((msg) => JSON.parse(msg)).reverse();
    } catch (error) {
      console.error("Redis get cached messages error:", error);
      return null;
    }
  }

  // Clear cache for a room (useful for maintenance)
  async clearRoomCache(roomId) {
    if (!this.isConnected) return;

    try {
      const key = `room:${roomId}:messages`;
      await this.client.del(key);
    } catch (error) {
      console.error("Redis clear cache error:", error);
    }
  }

  // Cache user session data
  async cacheUserSession(userId, sessionData) {
    if (!this.isConnected) return;

    try {
      const key = `user:${userId}:session`;
      await this.client.setEx(key, 24 * 60 * 60, JSON.stringify(sessionData)); // 24 hours
    } catch (error) {
      console.error("Redis cache user session error:", error);
    }
  }

  // Rate limiting for messages (10 messages per minute per user per room)
  async checkMessageRateLimit(userId, roomId) {
    if (!this.isConnected) return true; // Allow if Redis is down

    try {
      const key = `ratelimit:${userId}:${roomId}`;
      const windowSeconds = 60; // 1 minute window
      const maxMessages = 10;

      // Get current count
      const count = await this.client.get(key);

      if (!count) {
        // First message in window
        await this.client.setEx(key, windowSeconds, "1");
        return true;
      }

      if (parseInt(count) >= maxMessages) {
        return false; // Rate limit exceeded
      }

      // Increment count
      await this.client.incr(key);
      return true;
    } catch (error) {
      console.error("Redis rate limit check error:", error);
      return true; // Allow on error to avoid blocking legitimate users
    }
  }

  // Get remaining messages in current window
  async getRemainingMessages(userId, roomId) {
    if (!this.isConnected) return null;

    try {
      const key = `ratelimit:${userId}:${roomId}`;
      const count = await this.client.get(key);
      const maxMessages = 10;

      if (!count) return maxMessages;
      return Math.max(0, maxMessages - parseInt(count));
    } catch (error) {
      console.error("Redis get remaining messages error:", error);
      return null;
    }
  }
}

module.exports = new RedisService();
