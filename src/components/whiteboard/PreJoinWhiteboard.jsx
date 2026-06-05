import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-hot-toast';
import { io } from 'socket.io-client';

import { whiteboardAPI } from '../../services/whiteboardAPI';
import { setCurrentWhiteboard, setUserRole, setShareId } from '../../store/slices/whiteboardSlice';

const PreJoinWhiteboard = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { shareId } = useParams();
  const { user } = useSelector((state) => state.auth);
  
  const [whiteboardInfo, setWhiteboardInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [socket, setSocket] = useState(null);
  const [joinRequestSent, setJoinRequestSent] = useState(false);
  const [pollingInterval, setPollingInterval] = useState(null);

  useEffect(() => {
    const loadWhiteboardInfo = async () => {
      try {
        const response = await whiteboardAPI.getWhiteboard(shareId);
        if (response.success) {
          setWhiteboardInfo(response.data.whiteboard);
        } else {
          toast.error('Whiteboard not found');
          navigate('/dashboard');
        }
      } catch (error) {
        console.error('Failed to load whiteboard info:', error);
        toast.error('Failed to load whiteboard');
        navigate('/dashboard');
      } finally {
        setIsLoading(false);
      }
    };

    if (shareId) {
      loadWhiteboardInfo();
    }
  }, [shareId, navigate]);

  // Initialize socket connection
  useEffect(() => {
    if (!shareId || !user) return;

    // If socket already exists and is connected, don't create new one
    if (socket && socket.connected) {
      return;
    }

    // Initialize global event tracking if not exists
    if (!window.processedJoinEvents) {
      window.processedJoinEvents = new Set();
    }

    const socketConnection = io('http://localhost:5000', {
              query: {
          shareId: shareId,
          userId: user._id,
          username: user.username || user.email
        },
      transports: ['websocket'],
      timeout: 10000
    });

    setSocket(socketConnection);

    // Socket event listeners
    socketConnection.on('connect', () => {
      // Join the whiteboard room to receive events
      socketConnection.emit('join-whiteboard', {
        shareId: shareId,
        userId: user._id,
        username: user.username || user.email
      });
    });

    socketConnection.on('disconnect', (reason) => {
      // Socket disconnected
    });

    socketConnection.on('connect_error', (error) => {
      console.error('❌ Pre-join socket connection error:', error);
    });

    // Listen for join request acceptance
    socketConnection.on('join-request-accepted', (data) => {
      // Only proceed if this event is for the current user
      if (data.userId === user._id) {
        // Prevent duplicate toasts
        const eventKey = `join-accepted-${shareId}-${data.userId}-${data.timestamp || Date.now()}`;
        if (!window.processedJoinEvents) {
          window.processedJoinEvents = new Set();
        }
        
        // Add debounce to prevent rapid successive events
        const now = Date.now();
        const lastEventTime = window.lastJoinAcceptedTime || 0;
        if (now - lastEventTime < 2000) { // 2 second debounce
          return;
        }
        
        if (!window.processedJoinEvents.has(eventKey)) {
          window.processedJoinEvents.add(eventKey);
          window.lastJoinAcceptedTime = now;
          toast.success('Your join request was accepted!');
          
          // Automatically join the whiteboard
          handleJoinAfterAcceptance();
        }
      }
    });

    // Listen for join request denial
    socketConnection.on('join-request-denied', (data) => {
      // Only proceed if this event is for the current user
      if (data.userId === user._id) {
        // Prevent duplicate toasts
        const eventKey = `join-denied-${shareId}-${data.userId}-${data.timestamp || Date.now()}`;
        if (!window.processedJoinEvents) {
          window.processedJoinEvents = new Set();
        }
        
        if (!window.processedJoinEvents.has(eventKey)) {
          window.processedJoinEvents.add(eventKey);
          toast.error('Your join request was denied');
          
          // Redirect to dashboard after a short delay
          setTimeout(() => {
            navigate('/dashboard');
          }, 2000);
        }
      }
    });

    // Debug: Add a timeout to check if we're receiving events
    setTimeout(() => {
      // Check socket state after 5 seconds
    }, 5000);

    // Cleanup function
    return () => {
      if (socketConnection && socketConnection.connected) {
        socketConnection.disconnect();
      }
      // Clean up polling interval
      if (pollingInterval) {
        clearInterval(pollingInterval);
        setPollingInterval(null);
      }
    };
  }, [shareId, user]);

  // Cleanup polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [pollingInterval]);

  const handleJoinAfterAcceptance = async () => {
    try {
      const response = await whiteboardAPI.joinWhiteboard(shareId);
      if (response.success) {
        // Set the whiteboard data in Redux store
        dispatch(setCurrentWhiteboard(response.data.whiteboard));
        dispatch(setUserRole(response.data.userRole));
        dispatch(setShareId(shareId));
        
        // Don't show toast here as it might duplicate with socket event
        // toast.success('Joined whiteboard successfully!');
        navigate(`/whiteboard/${shareId}`);
      } else {
        toast.error('Failed to join whiteboard after acceptance');
      }
    } catch (error) {
      console.error('Failed to join whiteboard after acceptance:', error);
      toast.error('Failed to join whiteboard after acceptance');
    }
  };

  const handleAskToJoin = async () => {
    setIsJoining(true);
    try {
      // Request to join the whiteboard
      const response = await whiteboardAPI.requestJoinWhiteboard(shareId);
      if (response.success) {
        toast.success('Join request sent! Waiting for approval...');
        setJoinRequestSent(true);
        
        // Start polling to check if request was accepted
        const interval = setInterval(async () => {
          try {
            const whiteboardResponse = await whiteboardAPI.getWhiteboard(shareId);
            if (whiteboardResponse.success) {
              const whiteboard = whiteboardResponse.data.whiteboard;
              const isUserParticipant = whiteboard.participants.some(
                p => p.userId === user._id
              );
              
              if (isUserParticipant) {
                clearInterval(interval);
                setPollingInterval(null);
                // Don't show toast here as it will be shown by socket event
                handleJoinAfterAcceptance();
              }
            }
          } catch (error) {
            console.error('Polling error:', error);
          }
        }, 2000); // Check every 2 seconds
        
        setPollingInterval(interval);
      } else {
        toast.error('Failed to send join request');
      }
    } catch (error) {
      console.error('Failed to request join:', error);
      toast.error('Failed to send join request');
    } finally {
      setIsJoining(false);
    }
  };





  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
          <p className="mt-4 text-white">Loading whiteboard...</p>
        </div>
      </div>
    );
  }

  if (!whiteboardInfo) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-white">Whiteboard not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="bg-gray-800 rounded-lg p-8 w-96 max-w-md">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Ready to join?</h1>
          <p className="text-gray-400 mb-6">
            Join the whiteboard: <strong className="text-white">{whiteboardInfo.title}</strong>
          </p>
          
          <div className="space-y-4">
            {!joinRequestSent ? (
              <button
                onClick={handleAskToJoin}
                disabled={isJoining}
                className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {isJoining ? 'Sending request...' : 'Ask to join'}
              </button>
            ) : (
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-blue-400 font-medium">Waiting for approval...</p>
                <p className="text-gray-400 text-sm mt-2">Your join request has been sent to the whiteboard owner</p>
              </div>
            )}
          </div>

          <div className="mt-8 text-center">
            <p className="text-gray-500 text-sm">
              You're joining as <strong className="text-white">{user?.email}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PreJoinWhiteboard; 