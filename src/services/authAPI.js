import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Enable cookies
});

// Request interceptor - no token needed as cookies are used
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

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

const authAPI = {
  // Register user
  register: (userData) => {
    return api.post('/auth/register', userData);
  },

  // Login user
  login: (credentials) => {
    return api.post('/auth/login', credentials);
  },

  // Get current user
  getMe: () => {
    return api.get('/auth/me');
  },

  // Update user profile
  updateProfile: (profileData) => {
    return api.put('/auth/profile', profileData);
  },

  // Logout user
  logout: () => {
    return api.post('/auth/logout');
  },

  // Health check
  healthCheck: () => {
    return api.get('/health');
  },
};

export default authAPI; 