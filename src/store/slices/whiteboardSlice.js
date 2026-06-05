import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { whiteboardAPI } from '../../services/whiteboardAPI';

// Async thunks
export const createWhiteboard = createAsyncThunk(
  'whiteboard/create',
  async (title, { rejectWithValue }) => {
    try {
      const response = await whiteboardAPI.createWhiteboard(title);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create whiteboard');
    }
  }
);

export const joinWhiteboard = createAsyncThunk(
  'whiteboard/join',
  async (shareId, { rejectWithValue }) => {
    try {
      const response = await whiteboardAPI.joinWhiteboard(shareId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to join whiteboard');
    }
  }
);

export const endWhiteboard = createAsyncThunk(
  'whiteboard/end',
  async (shareId, { rejectWithValue }) => {
    try {
      const response = await whiteboardAPI.endWhiteboard(shareId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to end whiteboard');
    }
  }
);

const initialState = {
  currentWhiteboard: null,
  userRole: null,
  participants: [],
  isLoading: false,
  error: null,
  shareId: null
};

const whiteboardSlice = createSlice({
  name: 'whiteboard',
  initialState,
  reducers: {
    setCurrentWhiteboard: (state, action) => {
      state.currentWhiteboard = action.payload;
    },
    setUserRole: (state, action) => {
      state.userRole = action.payload;
    },
    setParticipants: (state, action) => {
      state.participants = action.payload;
    },
    addParticipant: (state, action) => {
      // Check if participant already exists by userId
      const existingIndex = state.participants.findIndex(
        p => p.userId === action.payload.userId
      );
      
      if (existingIndex !== -1) {
        // Update existing participant
        state.participants[existingIndex] = action.payload;
      } else {
        // Add new participant
        state.participants.push(action.payload);
      }
    },
    removeParticipant: (state, action) => {
      state.participants = state.participants.filter(
        p => p.userId !== action.payload.userId && p.socketId !== action.payload.socketId
      );
    },
    updateActiveParticipants: (state, action) => {
      // Replace the entire participants list with the active participants
      state.participants = action.payload;
    },
    setShareId: (state, action) => {
      state.shareId = action.payload;
    },
    clearWhiteboard: (state) => {
      state.currentWhiteboard = null;
      state.userRole = null;
      state.participants = [];
      state.shareId = null;
    },
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Create whiteboard
      .addCase(createWhiteboard.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createWhiteboard.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentWhiteboard = action.payload.whiteboard;
        state.shareId = action.payload.shareId;
        state.userRole = 'owner';
      })
      .addCase(createWhiteboard.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Join whiteboard
      .addCase(joinWhiteboard.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(joinWhiteboard.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentWhiteboard = action.payload.whiteboard;
        state.userRole = action.payload.userRole;
      })
      .addCase(joinWhiteboard.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // End whiteboard
      .addCase(endWhiteboard.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(endWhiteboard.fulfilled, (state) => {
        state.isLoading = false;
        state.currentWhiteboard = null;
        state.userRole = null;
        state.participants = [];
        state.shareId = null;
      })
      .addCase(endWhiteboard.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  }
});

export const {
  setCurrentWhiteboard,
  setUserRole,
  setParticipants,
  addParticipant,
  removeParticipant,
  updateActiveParticipants,
  setShareId,
  clearWhiteboard,
  clearError
} = whiteboardSlice.actions;

export default whiteboardSlice.reducer; 