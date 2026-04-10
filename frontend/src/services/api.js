import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem("refreshToken");
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refreshToken,
          });

          const { accessToken } = response.data;
          localStorage.setItem("token", accessToken);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        localStorage.removeItem("token");
        localStorage.removeItem("refreshToken");
        window.location.href = "/login";
        return Promise.reject(new Error("Session expired. Please login again."));
      }
    }

    if (error.response) {
      const { status, data } = error.response;
      let errorMessage = data.message || "An error occurred";

      switch (status) {
        case 400:
          errorMessage = data.message || "Invalid request. Please check your input.";
          break;
        case 401:
          errorMessage = "Authentication required. Please login.";
          break;
        case 403:
          errorMessage = "Access denied. You don't have permission for this action.";
          break;
        case 404:
          errorMessage = "The requested resource was not found.";
          break;
        case 409:
          errorMessage = data.message || "This action conflicts with existing data.";
          break;
        case 429:
          errorMessage = data.message || "Too many requests. Please wait and try again.";
          break;
        case 500:
          errorMessage = "Server error. Please try again later.";
          break;
        case 503:
          errorMessage = data.message || "Service temporarily unavailable.";
          break;
        default:
          errorMessage = data.message || `Error ${status}: ${data.error || "Unknown error"}`;
      }

      return Promise.reject(new Error(errorMessage));
    }

    if (error.request) {
      return Promise.reject(new Error("Network error. Please check your connection and try again."));
    }

    return Promise.reject(new Error("An unexpected error occurred. Please try again."));
  },
);

export const authService = {
  login: (email, password) => api.post("/auth/login", { email, password }),
  signup: (email, password) => api.post("/auth/signup", { email, password }),
  logout: (refreshToken) => api.post("/auth/logout", { refreshToken }),
  refreshToken: (refreshToken) => api.post("/auth/refresh", { refreshToken }),
};

export const roomService = {
  getAllRooms: () => api.get("/rooms"),
  createRoom: (name) => api.post("/rooms", { name }),
  joinRoom: (roomId) => api.post(`/rooms/${roomId}/join`),
  getRoom: (roomId) => api.get(`/rooms/${roomId}`),
  getRoomMessages: (roomId, params) => api.get(`/rooms/${roomId}/messages`, { params }),
  sendMessage: (roomId, content) => api.post(`/rooms/${roomId}/messages`, { content }),
  getRateLimitStatus: (roomId) => api.get(`/rooms/${roomId}/rate-limit`),
};

export const queueService = {
  getStats: () => api.get("/queue/stats"),
};

export const aiService = {
  getStatus: () => api.get("/ai/status"),
  summarizeChat: (roomId) => api.post(`/ai/rooms/${roomId}/summarize`),
  getChatInsights: (roomId) => api.post(`/ai/rooms/${roomId}/insights`),
};

export default api;
