const OpenAI = require("openai");

class AIService {
  constructor() {
    this.client = null;
    this.isInitialized = false;

    this.initialize();
  }

  initialize() {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey || apiKey === "your-openai-api-key-here") {
      console.warn(
        "OpenAI API key not configured. AI features will be disabled.",
      );
      return;
    }

    try {
      this.client = new OpenAI({
        apiKey: apiKey,
      });
      this.isInitialized = true;
      console.log("OpenAI client initialized successfully");
    } catch (error) {
      console.error("Failed to initialize OpenAI client:", error);
    }
  }

  async summarizeChat(messages, roomName = "chat") {
    if (!this.isInitialized) {
      throw new Error(
        "AI service not available - OpenAI API key not configured",
      );
    }

    try {
      // Prepare the conversation for summarization
      const conversationText = messages
        .map((msg) => `${msg.user.email}: ${msg.content}`)
        .join("\n");

      const prompt = `Please provide a concise summary of the following chat conversation in the "${roomName}" room. Focus on the main topics discussed, key decisions made, and any action items or conclusions reached. Keep the summary under 200 words.

Conversation:
${conversationText}

Summary:`;

      const response = await this.client.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content:
              "You are a helpful assistant that summarizes chat conversations. Provide clear, concise summaries that capture the essence of the discussion.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 300,
        temperature: 0.3,
      });

      const summary = response.choices[0]?.message?.content?.trim();

      if (!summary) {
        throw new Error("Failed to generate summary");
      }

      return {
        summary,
        messageCount: messages.length,
        generatedAt: new Date(),
        model: "gpt-3.5-turbo",
      };
    } catch (error) {
      console.error("AI summarization error:", error);

      if (error.response?.status === 401) {
        throw new Error("Invalid OpenAI API key");
      } else if (error.response?.status === 429) {
        throw new Error("OpenAI API rate limit exceeded");
      } else if (error.response?.status === 400) {
        throw new Error("Invalid request to OpenAI API");
      } else {
        throw new Error("AI summarization service temporarily unavailable");
      }
    }
  }

  async generateChatInsights(messages, roomName = "chat") {
    if (!this.isInitialized) {
      throw new Error(
        "AI service not available - OpenAI API key not configured",
      );
    }

    try {
      const conversationText = messages
        .map((msg) => `${msg.user.email}: ${msg.content}`)
        .join("\n");

      const prompt = `Analyze the following chat conversation and provide insights about:
1. Main topics discussed
2. Key participants and their roles
3. Any decisions or agreements reached
4. Questions or issues that remain unresolved
5. Overall sentiment and tone

Keep your analysis concise and structured.

Conversation:
${conversationText}

Analysis:`;

      const response = await this.client.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content:
              "You are an expert chat analyst. Provide structured insights about conversations, focusing on key elements and actionable information.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 500,
        temperature: 0.2,
      });

      const insights = response.choices[0]?.message?.content?.trim();

      if (!insights) {
        throw new Error("Failed to generate insights");
      }

      return {
        insights,
        messageCount: messages.length,
        generatedAt: new Date(),
        model: "gpt-3.5-turbo",
      };
    } catch (error) {
      console.error("AI insights error:", error);
      throw new Error("AI insights service temporarily unavailable");
    }
  }

  getStatus() {
    return {
      available: this.isInitialized,
      message: this.isInitialized
        ? "AI service is available"
        : "OpenAI API key is not configured",
    };
  }

  isAvailable() {
    return this.isInitialized;
  }
}

module.exports = new AIService();
