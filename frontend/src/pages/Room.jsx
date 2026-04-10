import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../components/Toast";
import { roomService, aiService } from "../services/api";
import { io } from "socket.io-client";
import "./Room.css";

const Room = () => {
  const { id: roomId } = useParams();
  const navigate = useNavigate();
  const { user, token, logout } = useAuth();
  const { showSuccess, showError, showWarning, showInfo } = useToast();

  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [rateLimit, setRateLimit] = useState(null);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState(null);
  const [aiInsights, setAiInsights] = useState(null);

  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    loadRoom();
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [roomId]);

  useEffect(() => {
    if (room && token) {
      initializeSocket();
    }
  }, [room, token]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    checkAIAvailability();
  }, []);

  const checkAIAvailability = async () => {
    try {
      const response = await aiService.getStatus();
      setAiAvailable(response.data.available);
    } catch (error) {
      console.error("Failed to check AI availability:", error);
      setAiAvailable(false);
    }
  };

  const loadRoom = async () => {
    try {
      const response = await roomService.getRoom(roomId);
      setRoom(response.data.room);
      showSuccess(`Joined room: ${response.data.room.name}`);
    } catch (error) {
      console.error("Failed to load room:", error);
      showError(error.message || "Failed to load room");
      setError(error.message || "Failed to load room");
    } finally {
      setLoading(false);
    }
  };

  const initializeSocket = () => {
    const newSocket = io("http://localhost:5000", {
      auth: {
        token: token,
      },
    });

    newSocket.on("connect", () => {
      console.log("Connected to server");
      setIsConnected(true);
      newSocket.emit("join-room", roomId);
    });

    newSocket.on("disconnect", () => {
      console.log("Disconnected from server");
      setIsConnected(false);
    });

    newSocket.on("room-messages", (roomMessages) => {
      setMessages(roomMessages);
    });

    newSocket.on("new-message", (message) => {
      setMessages((prev) => [...prev, message]);
    });

    newSocket.on("user-joined", (data) => {
      console.log(`${data.user.email} joined the room`);
      showInfo(`${data.user.email} joined the room`);
    });

    newSocket.on("user-left", (data) => {
      console.log(`${data.user.email} left the room`);
      showInfo(`${data.user.email} left the room`);
    });

    newSocket.on("error", (error) => {
      console.error("Socket error:", error);
      showError(error.message || "Connection error");
    });

    socketRef.current = newSocket;
    setSocket(newSocket);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;

    try {
      socket.emit("send-message", {
        roomId,
        content: newMessage.trim(),
      });
      setNewMessage("");
    } catch (error) {
      console.error("Failed to send message:", error);
      showError("Failed to send message");
    }
  };

  const loadRateLimitStatus = async () => {
    try {
      const response = await roomService.getRateLimitStatus(roomId);
      setRateLimit(response.data);
    } catch (error) {
      console.error("Failed to load rate limit:", error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const generateSummary = async () => {
    if (!aiAvailable) {
      showWarning("AI service is not available");
      return;
    }

    setAiLoading(true);
    try {
      const response = await aiService.summarizeChat(roomId);
      setAiSummary(response.data);
      showSuccess("Chat summary generated successfully");
    } catch (error) {
      console.error("Failed to generate summary:", error);
      showError(error.message || "Failed to generate chat summary");
    } finally {
      setAiLoading(false);
    }
  };

  const generateInsights = async () => {
    if (!aiAvailable) {
      showWarning("AI service is not available");
      return;
    }

    setAiLoading(true);
    try {
      const response = await aiService.getChatInsights(roomId);
      setAiInsights(response.data);
      showSuccess("Chat insights generated successfully");
    } catch (error) {
      console.error("Failed to generate insights:", error);
      showError(error.message || "Failed to generate chat insights");
    } finally {
      setAiLoading(false);
    }
  };

  const handleLogout = async () => {
    if (socket) {
      socket.disconnect();
    }
    await logout();
    navigate("/login");
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="room">
        <div className="loading">Loading room...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="room">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={() => navigate("/dashboard")}>
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="room">
      <header className="room-header">
        <div className="header-content">
          <div className="room-info">
            <h1>{room?.name}</h1>
            <div className="connection-status">
              <span className={isConnected ? "connected" : "disconnected"}>
                {isConnected ? "🟢 Connected" : "🔴 Disconnected"}
              </span>
            </div>
          </div>
          <div className="header-actions">
            {aiAvailable && (
              <>
                <button
                  onClick={generateSummary}
                  className="ai-btn summary-btn"
                  disabled={aiLoading}
                >
                  {aiLoading ? "Generating..." : "📝 Summarize"}
                </button>
                <button
                  onClick={generateInsights}
                  className="ai-btn insights-btn"
                  disabled={aiLoading}
                >
                  {aiLoading ? "Analyzing..." : "🔍 Insights"}
                </button>
              </>
            )}
            <button onClick={loadRateLimitStatus} className="rate-limit-btn">
              Check Rate Limit
            </button>
            <button onClick={() => navigate("/dashboard")} className="back-btn">
              Back to Dashboard
            </button>
            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </div>
        </div>
      </header>

      {rateLimit && (
        <div className="rate-limit-info">
          <p>
            Messages remaining: {rateLimit.remaining}/{rateLimit.limit}
          </p>
          <p>Resets in {rateLimit.windowSeconds} seconds</p>
        </div>
      )}

      {aiSummary && (
        <div className="ai-result summary-result">
          <h3>📝 Chat Summary</h3>
          <p>{aiSummary.summary}</p>
          <small>
            Based on {aiSummary.messageCount} messages • Generated{" "}
            {new Date(aiSummary.generatedAt).toLocaleString()}
          </small>
          <button
            onClick={() => setAiSummary(null)}
            className="close-ai-result"
          >
            ×
          </button>
        </div>
      )}

      {aiInsights && (
        <div className="ai-result insights-result">
          <h3>🔍 Chat Insights</h3>
          <div className="insights-content">
            {aiInsights.insights.split("\n").map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </div>
          <small>
            Based on {aiInsights.messageCount} messages • Generated{" "}
            {new Date(aiInsights.generatedAt).toLocaleString()}
          </small>
          <button
            onClick={() => setAiInsights(null)}
            className="close-ai-result"
          >
            ×
          </button>
        </div>
      )}

      <div className="room-content">
        <div className="messages-container">
          <div className="messages-list">
            {messages.length === 0 ? (
              <div className="no-messages">
                <p>No messages yet. Start the conversation!</p>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`message ${message.user.id === user.id ? "own" : "other"}`}
                >
                  <div className="message-header">
                    <span className="message-user">{message.user.email}</span>
                    <span className="message-time">
                      {formatTime(message.createdAt)}
                    </span>
                  </div>
                  <div className="message-content">{message.content}</div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <form onSubmit={sendMessage} className="message-form">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            disabled={!isConnected}
            maxLength={500}
          />
          <button type="submit" disabled={!newMessage.trim() || !isConnected}>
            Send
          </button>
        </form>
      </div>
    </div>
  );
};

export default Room;
