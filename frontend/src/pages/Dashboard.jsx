import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../components/Toast";
import { roomService } from "../services/api";
import "./Dashboard.css";

const Dashboard = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [creating, setCreating] = useState(false);

  const { user, logout } = useAuth();
  const { showError, showSuccess } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadRooms();
  }, []);

  const loadRooms = async () => {
    try {
      const response = await roomService.getAllRooms();
      setRooms(response.data.rooms);
    } catch (error) {
      console.error("Failed to load rooms:", error);
      const message = error.message || "Failed to load rooms";
      setError(message);
      showError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;

    setCreating(true);
    try {
      await roomService.createRoom(newRoomName.trim());
      setNewRoomName("");
      setShowCreateForm(false);
      showSuccess("Room created successfully");
      loadRooms(); // Reload rooms
    } catch (error) {
      console.error("Failed to create room:", error);
      const message = error.message || "Failed to create room";
      setError(message);
      showError(message);
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = async (roomId) => {
    try {
      await roomService.joinRoom(roomId);
      navigate(`/room/${roomId}`);
    } catch (error) {
      console.error("Failed to join room:", error);
      const message =
        error.response?.data?.error || error.message || "Failed to join room";
      setError(message);
      showError(message);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="dashboard">
        <div className="loading">Loading rooms...</div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>CollabX Dashboard</h1>
          <div className="user-info">
            <span>Welcome, {user?.email}</span>
            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="rooms-section">
          <div className="rooms-header">
            <h2>Rooms</h2>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="create-room-btn"
            >
              {showCreateForm ? "Cancel" : "Create Room"}
            </button>
          </div>

          {error && <div className="error-message">{error}</div>}

          {showCreateForm && (
            <form onSubmit={handleCreateRoom} className="create-room-form">
              <input
                type="text"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="Enter room name"
                required
                disabled={creating}
              />
              <button type="submit" disabled={creating || !newRoomName.trim()}>
                {creating ? "Creating..." : "Create"}
              </button>
            </form>
          )}

          <div className="rooms-grid">
            {rooms.length === 0 ? (
              <div className="no-rooms">
                <p>No rooms available. Create your first room!</p>
              </div>
            ) : (
              rooms.map((room) => (
                <div key={room.id} className="room-card">
                  <div className="room-info">
                    <h3>{room.name}</h3>
                    <p>Created by: {room.creator.email}</p>
                    <div className="room-stats">
                      <span>{room._count.participants} members</span>
                      <span>{room._count.messages} messages</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleJoinRoom(room.id)}
                    className="join-room-btn"
                  >
                    Join Room
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
