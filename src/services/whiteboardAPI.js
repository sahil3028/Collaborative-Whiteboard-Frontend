import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance with cookies for authentication
const createAxiosInstance = () => {
  const api = axios.create({
    baseURL: API_URL,
    headers: {
      'Content-Type': 'application/json',
    },
    withCredentials: true, // Enable cookies for authentication
  });

  // Response interceptor to handle errors
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        // Clear user data on 401 (access token expired)
        localStorage.removeItem('user');
        // Redirect to login page
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }
  );

  return api;
};

// Whiteboard API functions
export const whiteboardAPI = {
  // Create a new whiteboard
  createWhiteboard: async (title) => {
    const api = createAxiosInstance();
    const response = await api.post('/whiteboard', { title });
    return response.data;
  },

  // Get user's whiteboards
  getUserWhiteboards: async () => {
    const api = createAxiosInstance();
    const response = await api.get('/whiteboard/my');
    return response.data;
  },

  // Get recent whiteboards (last 3)
  getRecentWhiteboards: async () => {
    const api = createAxiosInstance();
    const response = await api.get('/whiteboard/recent');
    return response.data;
  },

  // Get dashboard statistics
  getDashboardStats: async () => {
    const api = createAxiosInstance();
    const response = await api.get('/whiteboard/stats');
    return response.data;
  },

  // Get whiteboard by share ID
  getWhiteboard: async (shareId) => {
    const api = createAxiosInstance();
    // Add cache-busting parameter to ensure fresh data
    const timestamp = Date.now();
    const response = await api.get(`/whiteboard/${shareId}?t=${timestamp}`);
    return response.data;
  },

  // Join whiteboard
  joinWhiteboard: async (shareId) => {
    const api = createAxiosInstance();
    const response = await api.post(`/whiteboard/${shareId}/join`);
    return response.data;
  },

  // Update drawing data
  updateDrawingData: async (shareId, drawingData) => {
    const api = createAxiosInstance();
    const response = await api.put(`/whiteboard/${shareId}/drawing`, { drawingData });
    return response.data;
  },

  // Get drawing data
  getDrawingData: async (shareId) => {
    const api = createAxiosInstance();
    const response = await api.get(`/whiteboard/${shareId}/drawing`);
    return response.data;
  },

  // Clear canvas and drawing data
  clearCanvas: async (shareId) => {
    const api = createAxiosInstance();
    const response = await api.delete(`/whiteboard/${shareId}/drawing`);
    return response.data;
  },

  // End whiteboard session
  endWhiteboard: async (shareId) => {
    const api = createAxiosInstance();
    const response = await api.delete(`/whiteboard/${shareId}`);
    return response.data;
  },

  // Rename whiteboard (only owner)
  renameWhiteboard: async (shareId, title) => {
    const api = createAxiosInstance();
    const response = await api.put(`/whiteboard/${shareId}/rename`, { title });
    return response.data;
  },

  // AI Analysis functions
  // Analyze whiteboard with AI
  analyzeWhiteboard: async (shareId, apiKey, whiteboardImage = null) => {
    const api = createAxiosInstance();
    const response = await api.post(`/ai/whiteboard/${shareId}/analyze`, { 
      apiKey,
      whiteboardImage 
    });
    return response.data;
  },

  // Generate and download PDF summary
  generateSummaryPDF: async (shareId, apiKey, whiteboardImage = null) => {
    const api = createAxiosInstance();
    const response = await api.post(`/ai/whiteboard/${shareId}/summary-pdf`, { 
      apiKey,
      whiteboardImage 
    }, {
      responseType: 'blob'
    });
    return response;
  },

  // Get analysis history
  getAnalysisHistory: async (shareId) => {
    const api = createAxiosInstance();
    const response = await api.get(`/ai/whiteboard/${shareId}/analysis-history`);
    return response.data;
  },

  // Get specific analysis by ID
  getAnalysisById: async (analysisId) => {
    const api = createAxiosInstance();
    const response = await api.get(`/ai/analysis/${analysisId}`);
    return response.data;
  },

  // Delete analysis by ID
  deleteAnalysis: async (analysisId) => {
    const api = createAxiosInstance();
    const response = await api.delete(`/ai/analysis/${analysisId}`);
    return response.data;
  },

  // Join request functions
  requestJoinWhiteboard: async (shareId) => {
    const api = createAxiosInstance();
    const response = await api.post(`/whiteboard/${shareId}/request-join`);
    return response.data;
  },

  acceptJoinRequest: async (shareId, userId) => {
    const api = createAxiosInstance();
    const response = await api.post(`/whiteboard/${shareId}/accept-join`, { userId });
    return response.data;
  },

  denyJoinRequest: async (shareId, userId) => {
    const api = createAxiosInstance();
    const response = await api.post(`/whiteboard/${shareId}/deny-join`, { userId });
    return response.data;
  },

  // Leave whiteboard session (for participants)
  leaveWhiteboard: async (shareId) => {
    const api = createAxiosInstance();
    const response = await api.post(`/whiteboard/${shareId}/leave`);
    return response.data;
  },



  // Toggle individual participant permissions (owner only)
  toggleParticipantPermissions: async (shareId, participantId) => {
    const api = createAxiosInstance();
    const response = await api.put(`/whiteboard/${shareId}/participant/${participantId}/toggle-permissions`);
    return response.data;
  }
}; 