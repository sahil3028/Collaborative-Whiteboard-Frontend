import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { fabric } from 'fabric';
import { io } from 'socket.io-client';
import { toast } from 'react-hot-toast';
import { 
  X, 
  Users, 
  Share2, 
  Info, 
  UserPlus, 
  Copy, 
  LogOut,
  PenTool,
  Type,
  Square,
  Circle,
  Triangle,
  Minus,
  Move,
  RotateCw,
  Palette,
  Eraser,
  Undo,
  Redo,
  Download,
  Upload,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Eye,
  Image,
  Video,
  FileImage,
  FileVideo
} from 'lucide-react';
import { endWhiteboard, setCurrentWhiteboard, setUserRole, setShareId, updateActiveParticipants } from '../../store/slices/whiteboardSlice';
import { whiteboardAPI } from '../../services/whiteboardAPI';
import multimediaAPI from '../../services/multimediaAPI';
import AIAnalysisPanel from './AIAnalysisPanel';
import AIAnalysisButton from './AIAnalysisButton';

const Whiteboard = () => {
  const canvasRef = useRef(null);
  const [canvas, setCanvas] = useState(null);
  const [socket, setSocket] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [participantsLoading, setParticipantsLoading] = useState(false);

  // Drawing tools state
  const [selectedTool, setSelectedTool] = useState('pen');
  const [selectedColor, setSelectedColor] = useState('#000000');
  const [brushSize, setBrushSize] = useState(2);
  const [fontSize, setFontSize] = useState(16);
  const [fontFamily, setFontFamily] = useState('Arial');
  const [isDrawingMode, setIsDrawingMode] = useState(true);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Cursor tracking state
  const [otherUserCursors, setOtherUserCursors] = useState({});
  const [isTrackingCursor, setIsTrackingCursor] = useState(true); // Enable by default
  const cursorThrottleRef = useRef({});

  const [showAIAnalysis, setShowAIAnalysis] = useState(false);
  const [showSharePopup, setShowSharePopup] = useState(false);
  const [showAddPeoplePopup, setShowAddPeoplePopup] = useState(false);
  const [showDeletePopup, setShowDeletePopup] = useState(false);
  const [showEndSessionPopup, setShowEndSessionPopup] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [isNewWhiteboard, setIsNewWhiteboard] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editingTitle, setEditingTitle] = useState('');
  const [joinRequests, setJoinRequests] = useState([]);
  const [showJoinRequestPopup, setShowJoinRequestPopup] = useState(false);
  const [isAcceptingJoinRequest, setIsAcceptingJoinRequest] = useState(false);
  const lastUserEventRef = useRef({}); // Track last user events to prevent duplicates

  // Multimedia state
  const [showMediaUpload, setShowMediaUpload] = useState(false);
  const [mediaType, setMediaType] = useState('image'); // 'image' or 'video'
  const [mediaUploadMode, setMediaUploadMode] = useState('file'); // 'file' or 'url'
  const [mediaURL, setMediaURL] = useState('');
  const fileInputRef = useRef(null);

  // Color palette
  const colors = [
    '#000000', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', 
    '#FF00FF', '#00FFFF', '#FFA500', '#800080', '#008000',
    '#FFC0CB', '#A52A2A', '#808080', '#FFFFFF'
  ];

  // Font families
  const fontFamilies = ['Arial', 'Times New Roman', 'Courier New', 'Georgia', 'Verdana'];

  // Brush sizes
  const brushSizes = [1, 2, 3, 5, 8, 12, 16, 20];

  // Font sizes
  const fontSizes = [12, 14, 16, 18, 20, 24, 28, 32, 36, 48];

  // Helper function to ensure all objects have proper transformation controls
  const ensureObjectControls = (canvas) => {
    if (!canvas) return;
    canvas.getObjects().forEach(obj => {
      // Apply controls to all selectable objects
      if (obj.selectable !== false) {
        obj.set({
          hasControls: true,
          hasBorders: true,
          lockUniScaling: false,
          lockRotation: false,
          lockMovementX: false,
          lockMovementY: false,
          transparentCorners: false,
          cornerColor: 'rgba(102,153,255,0.8)',
          cornerSize: 10,
          cornerStyle: 'circle',
          borderColor: 'rgba(102,153,255,0.8)',
          borderScaleFactor: 2
        });
      }
    });
  };

  // Helper function to ensure image objects have proper transformation controls (legacy)
  const ensureImageControls = (canvas) => {
    ensureObjectControls(canvas);
  };

  // Helper function to recreate video elements when loading canvas
  const recreateVideoElements = (canvas) => {
    if (!canvas) return;
    canvas.getObjects().forEach(obj => {
      if (obj.data && obj.data.type === 'multimedia' && obj.data.fileType === 'video') {
        // Remove the placeholder object
        canvas.remove(obj);
        
        // Create new video element
        const videoUrl = obj.data.fileUrl;
        const videoElement = document.createElement('video');
        videoElement.src = videoUrl;
        videoElement.controls = true;
        videoElement.preload = 'metadata';
        videoElement.style.width = '300px';
        videoElement.style.height = '200px';
        videoElement.style.objectFit = 'contain';
        
        // Create fabric.js video object with same properties
        const fabricVideo = new fabric.Image(videoElement, {
          left: obj.left,
          top: obj.top,
          width: obj.width || 300,
          height: obj.height || 200,
          scaleX: obj.scaleX || 1,
          scaleY: obj.scaleY || 1,
          angle: obj.angle || 0,
          selectable: true,
          evented: true,
          hasControls: true,
          hasBorders: true,
          lockUniScaling: false,
          lockRotation: false,
          lockMovementX: false,
          lockMovementY: false,
          transparentCorners: false,
          cornerColor: 'rgba(102,153,255,0.8)',
          cornerSize: 10,
          cornerStyle: 'circle',
          borderColor: 'rgba(102,153,255,0.8)',
          borderScaleFactor: 2,
          data: obj.data
        });
        
        canvas.add(fabricVideo);
      }
    });
    canvas.renderAll();
  };

  // Tool functions
  const handleToolChange = (tool) => {
    setSelectedTool(tool);
    if (!canvas) return;

    // Remove all cursor classes from canvas container
    const canvasContainer = canvasRef.current?.parentElement;
    if (canvasContainer) {
      canvasContainer.classList.remove('cursor-pen', 'cursor-eraser', 'cursor-text', 'cursor-select', 'cursor-shape', 'cursor-media');
    }

    // Clear any active selection
    canvas.discardActiveObject();
    canvas.renderAll();

    switch (tool) {
      case 'pen':
        canvas.isDrawingMode = true;
        canvas.freeDrawingBrush = new fabric.PencilBrush(canvas);
        canvas.freeDrawingBrush.color = selectedColor;
        canvas.freeDrawingBrush.width = brushSize;
        canvas.selection = false;
        if (canvasContainer) {
          canvasContainer.classList.add('cursor-pen');
        }
        break;
      case 'eraser':
        canvas.isDrawingMode = false;
        canvas.selection = false;
        canvas.defaultCursor = 'crosshair';
        if (canvasContainer) {
          canvasContainer.classList.add('cursor-eraser');
        }
        // Custom eraser implementation will be handled in mouse events
        break;
      case 'text':
        canvas.isDrawingMode = false;
        canvas.selection = true;
        canvas.defaultCursor = 'text';
        console.log('Text tool selected');
        if (canvasContainer) {
          canvasContainer.classList.add('cursor-text');
        }
        break;
      case 'select':
        canvas.isDrawingMode = false;
        canvas.selection = true;
        canvas.defaultCursor = 'default';
        if (canvasContainer) {
          canvasContainer.classList.add('cursor-select');
        }
        break;
      case 'rectangle':
      case 'circle':
      case 'triangle':
      case 'line':
        canvas.isDrawingMode = false;
        canvas.selection = false;
        canvas.defaultCursor = 'crosshair';
        if (canvasContainer) {
          canvasContainer.classList.add('cursor-shape');
        }
        break;
      case 'image':
      case 'video':
        canvas.isDrawingMode = false;
        canvas.selection = true;
        canvas.defaultCursor = 'default';
        if (canvasContainer) {
          canvasContainer.classList.add('cursor-media');
        }
        handleMediaUpload(tool);
        break;
      default:
        canvas.isDrawingMode = false;
        canvas.selection = true;
        canvas.defaultCursor = 'default';
        if (canvasContainer) {
          canvasContainer.classList.add('cursor-select');
        }
    }
  };

  const handleColorChange = (color) => {
    setSelectedColor(color);
    if (canvas && canvas.freeDrawingBrush) {
      canvas.freeDrawingBrush.color = color;
    }
  };

  const handleBrushSizeChange = (size) => {
    setBrushSize(size);
    if (canvas && canvas.freeDrawingBrush) {
      canvas.freeDrawingBrush.width = size;
    }
  };

  const handleFontSizeChange = (size) => {
    setFontSize(size);
  };

  const handleFontFamilyChange = (font) => {
    setFontFamily(font);
  };

  const handleUndo = () => {
    if (canvas && canvas._objects.length > 0) {
      canvas.remove(canvas._objects[canvas._objects.length - 1]);
      canvas.renderAll();
      saveCanvasState();
    }
  };

  const handleRedo = () => {
    // Redo functionality would require maintaining a redo stack
    // For now, this is a placeholder
    toast.info('Redo functionality coming soon');
  };

  const handleZoomIn = () => {
    if (canvas) {
      const zoom = canvas.getZoom();
      canvas.setZoom(Math.min(zoom * 1.1, 5));
      canvas.renderAll();
    }
  };

  const handleZoomOut = () => {
    if (canvas) {
      const zoom = canvas.getZoom();
      canvas.setZoom(Math.max(zoom / 1.1, 0.1));
      canvas.renderAll();
    }
  };

  const handleResetZoom = () => {
    if (canvas) {
      canvas.setZoom(1);
      canvas.renderAll();
    }
  };

  const handleRotate = () => {
    if (canvas) {
      const activeObject = canvas.getActiveObject();
      if (activeObject) {
        activeObject.rotate((activeObject.angle || 0) + 90);
        canvas.renderAll();
        saveCanvasState();
      }
    }
  };

  const handleDownload = () => {
    if (canvas) {
      const dataURL = canvas.toDataURL({
        format: 'png',
        quality: 1
      });
      const link = document.createElement('a');
      link.download = 'whiteboard.png';
      link.href = dataURL;
      link.click();
    }
  };

  // Multimedia handling functions
  const handleMediaUpload = (type) => {
    setMediaType(type);
    setShowMediaUpload(true);
  };

  const handleFileSelect = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file using multimedia API
    const validation = multimediaAPI.validateFile(file);
    if (!validation.isValid) {
      toast.error(validation.errors.join(', '));
      return;
    }

    try {
      const currentShareId = shareId || urlShareId;
      const whiteboardId = currentWhiteboard?._id || currentShareId;

      // Upload file to multimedia service
      const uploadResult = await multimediaAPI.uploadFile(file, currentShareId, whiteboardId);
      
      if (uploadResult.success) {
        const fileData = uploadResult.data;
        
        // Safety check for fileType
        if (!fileData) {
          console.error('Invalid file data received:', fileData);
          toast.error('Invalid file data received from server');
          return;
        }
        
        // Fallback: determine fileType from file's MIME type if not provided by server
        if (!fileData.fileType && file) {
          if (file.type.startsWith('image/')) {
            fileData.fileType = 'image';
          } else if (file.type.startsWith('video/')) {
            fileData.fileType = 'video';
          } else if (file.type.startsWith('audio/')) {
            fileData.fileType = 'audio';
          } else {
            console.error('Unsupported file type:', file.type);
            toast.error('Unsupported file type');
            return;
          }
        }
        
        // Add file to canvas based on type
        if (fileData.fileType === 'image') {
          fabric.Image.fromURL(multimediaAPI.getFileUrlWithUploads(fileData.filename), (img) => {
            // Scale image to fit canvas if it's too large
            const maxWidth = canvas.width * 0.8;
            const maxHeight = canvas.height * 0.8;
            
            if (img.width > maxWidth || img.height > maxHeight) {
              const scale = Math.min(maxWidth / img.width, maxHeight / img.height);
              img.scale(scale);
            }
            
            // Center the image on canvas
            img.set({
              left: (canvas.width - img.width * img.scaleX) / 2,
              top: (canvas.height - img.height * img.scaleY) / 2,
              selectable: true,
              evented: true,
              hasControls: true,
              hasBorders: true,
              lockUniScaling: false,
              lockRotation: false,
              lockMovementX: false,
              lockMovementY: false,
              transparentCorners: false,
              cornerColor: 'rgba(102,153,255,0.8)',
              cornerSize: 10,
              cornerStyle: 'circle',
              borderColor: 'rgba(102,153,255,0.8)',
              borderScaleFactor: 2,
              data: { 
                type: 'multimedia', 
                fileId: fileData.id,
                filename: fileData.filename,
                originalName: fileData.originalName
              }
            });
            
            canvas.add(img);
            canvas.setActiveObject(img);
            canvas.renderAll();
            saveCanvasState();
            
            // Switch to select tool for image manipulation
            handleToolChange('select');
            
            // Emit to other users
            if (socket && currentShareId) {
              socket.emit('draw', {
                shareId: currentShareId,
                drawingData: JSON.stringify(canvas.toJSON()),
                userId: user._id,
                username: user.username
              });
            }
            
            toast.success('Image uploaded and added successfully!');
          }, { crossOrigin: 'anonymous' });
        } else if (fileData.fileType === 'video') {
          // Create video element
          const videoUrl = multimediaAPI.getFileUrlWithUploads(fileData.filename);
          
          // Create a video element
          const videoElement = document.createElement('video');
          videoElement.src = videoUrl;
          videoElement.controls = true;
          videoElement.preload = 'metadata';
          videoElement.style.width = '300px';
          videoElement.style.height = '200px';
          videoElement.style.objectFit = 'contain';
          
          // Create fabric.js video object
          const fabricVideo = new fabric.Image(videoElement, {
            left: canvas.width / 2 - 150,
            top: canvas.height / 2 - 100,
            width: 300,
            height: 200,
            selectable: true,
            evented: true,
            hasControls: true,
            hasBorders: true,
            lockUniScaling: false,
            lockRotation: false,
            lockMovementX: false,
            lockMovementY: false,
            transparentCorners: false,
            cornerColor: 'rgba(102,153,255,0.8)',
            cornerSize: 10,
            cornerStyle: 'circle',
            borderColor: 'rgba(102,153,255,0.8)',
            borderScaleFactor: 2,
            data: { 
              type: 'multimedia', 
              fileId: fileData.id,
              filename: fileData.filename,
              originalName: fileData.originalName,
              fileType: 'video',
              fileUrl: videoUrl
            }
          });
          
          // Add video to canvas
          canvas.add(fabricVideo);
          canvas.setActiveObject(fabricVideo);
          canvas.renderAll();
          saveCanvasState();
          
          // Emit to other users
          if (socket && currentShareId) {
            socket.emit('draw', {
              shareId: currentShareId,
              drawingData: JSON.stringify(canvas.toJSON()),
              userId: user._id,
              username: user.username
            });
          }
          
          toast.success('Video uploaded and added successfully!');
        }
      }
      
      setShowMediaUpload(false);
      event.target.value = ''; // Reset file input
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload file');
    }
  };

  const handleShowMediaUpload = () => {
    setShowMediaUpload(true);
  };

  const handleCloseMediaUpload = () => {
    setShowMediaUpload(false);
  };

  const handleAddMediaFromURL = async (url, type) => {
    if (!canvas) return;

    try {
      const currentShareId = shareId || urlShareId;
      const whiteboardId = currentWhiteboard?._id || currentShareId;

      // Upload from URL using multimedia API
      const uploadResult = await multimediaAPI.uploadFromUrl(url, type, currentShareId, whiteboardId);
      
      if (uploadResult.success) {
        const fileData = uploadResult.data;
        
        if (fileData.fileType === 'image') {
          fabric.Image.fromURL(multimediaAPI.getFileUrlWithUploads(fileData.filename), (img) => {
            // Scale image to fit canvas if it's too large
            const maxWidth = canvas.width * 0.8;
            const maxHeight = canvas.height * 0.8;
            
            if (img.width > maxWidth || img.height > maxHeight) {
              const scale = Math.min(maxWidth / img.width, maxHeight / img.height);
              img.scale(scale);
            }
            
            // Center the image on canvas
            img.set({
              left: (canvas.width - img.width * img.scaleX) / 2,
              top: (canvas.height - img.height * img.scaleY) / 2,
              selectable: true,
              evented: true,
              hasControls: true,
              hasBorders: true,
              lockUniScaling: false,
              lockRotation: false,
              lockMovementX: false,
              lockMovementY: false,
              transparentCorners: false,
              cornerColor: 'rgba(102,153,255,0.8)',
              cornerSize: 10,
              cornerStyle: 'circle',
              borderColor: 'rgba(102,153,255,0.8)',
              borderScaleFactor: 2,
              data: { 
                type: 'multimedia', 
                fileId: fileData.id,
                filename: fileData.filename,
                originalName: fileData.originalName
              }
            });
            
            canvas.add(img);
            canvas.setActiveObject(img);
            canvas.renderAll();
            saveCanvasState();
            
            // Switch to select tool for image manipulation
            handleToolChange('select');
            
            // Emit to other users
            if (socket && currentShareId) {
              socket.emit('draw', {
                shareId: currentShareId,
                drawingData: JSON.stringify(canvas.toJSON()),
                userId: user._id,
                username: user.username
              });
            }
            
            toast.success('Image uploaded from URL successfully!');
          }, { crossOrigin: 'anonymous' });
        } else if (fileData.fileType === 'video') {
          // Create video element
          const videoUrl = multimediaAPI.getFileUrlWithUploads(fileData.filename);
          
          // Create a video element
          const videoElement = document.createElement('video');
          videoElement.src = videoUrl;
          videoElement.controls = true;
          videoElement.preload = 'metadata';
          videoElement.style.width = '300px';
          videoElement.style.height = '200px';
          videoElement.style.objectFit = 'contain';
          
          // Create fabric.js video object
          const fabricVideo = new fabric.Image(videoElement, {
            left: canvas.width / 2 - 150,
            top: canvas.height / 2 - 100,
            width: 300,
            height: 200,
            selectable: true,
            evented: true,
            hasControls: true,
            hasBorders: true,
            lockUniScaling: false,
            lockRotation: false,
            lockMovementX: false,
            lockMovementY: false,
            transparentCorners: false,
            cornerColor: 'rgba(102,153,255,0.8)',
            cornerSize: 10,
            cornerStyle: 'circle',
            borderColor: 'rgba(102,153,255,0.8)',
            borderScaleFactor: 2,
            data: { 
              type: 'multimedia', 
              fileId: fileData.id,
              filename: fileData.filename,
              originalName: fileData.originalName,
              fileType: 'video',
              fileUrl: videoUrl
            }
          });
          
          // Add video to canvas
          canvas.add(fabricVideo);
          canvas.setActiveObject(fabricVideo);
          canvas.renderAll();
          saveCanvasState();
          
          // Emit to other users
          if (socket && currentShareId) {
            socket.emit('draw', {
              shareId: currentShareId,
              drawingData: JSON.stringify(canvas.toJSON()),
              userId: user._id,
              username: user.username
            });
          }
          
          toast.success('Video uploaded from URL successfully!');
        }
      }
    } catch (error) {
      console.error('URL upload error:', error);
      toast.error(error.message || 'Failed to upload from URL');
    }
  };

  // Canvas event handlers for shapes and text
  const handleCanvasClick = (e) => {
    if (!canvas || selectedTool === 'pen' || selectedTool === 'eraser') return;

    const pointer = canvas.getPointer(e.e);
    
    // Check if user has permission to draw
    if (userRole === 'viewer') {
      toast.error('Viewers cannot add shapes or text');
      return;
    }
    
    // Handle text tool
    if (selectedTool === 'text') {
      console.log('Creating text object at:', pointer.x, pointer.y);
      const text = new fabric.IText('Click to edit', {
        left: pointer.x,
        top: pointer.y,
        fontSize: fontSize,
        fontFamily: fontFamily,
        fill: selectedColor,
        selectable: true,
        editable: true,
        hasControls: true,
        hasBorders: true,
        lockUniScaling: false,
        lockRotation: false,
        lockMovementX: false,
        lockMovementY: false,
        transparentCorners: false,
        cornerColor: 'rgba(102,153,255,0.8)',
        cornerSize: 10,
        cornerStyle: 'circle',
        borderColor: 'rgba(102,153,255,0.8)',
        borderScaleFactor: 2
      });
      canvas.add(text);
      canvas.setActiveObject(text);
      text.enterEditing();
      canvas.renderAll();
      
      // Save state and emit
      saveCanvasState();
      const currentShareId = shareId || urlShareId;
      if (socket && currentShareId) {
        socket.emit('draw', {
          shareId: currentShareId,
          drawingData: JSON.stringify(canvas.toJSON()),
          userId: user._id,
          username: user.username
        });
      }
      return;
    }
    
    // For shape tools, only handle clicks on empty canvas
    if (e.target) return;
    
    let newObject;
    
    switch (selectedTool) {
      case 'rectangle':
        newObject = new fabric.Rect({
          left: pointer.x,
          top: pointer.y,
          width: 100,
          height: 100,
          fill: 'transparent',
          stroke: selectedColor,
          strokeWidth: brushSize,
          selectable: true,
          hasControls: true,
          hasBorders: true,
          lockUniScaling: false,
          lockRotation: false,
          lockMovementX: false,
          lockMovementY: false,
          transparentCorners: false,
          cornerColor: 'rgba(102,153,255,0.8)',
          cornerSize: 10,
          cornerStyle: 'circle',
          borderColor: 'rgba(102,153,255,0.8)',
          borderScaleFactor: 2
        });
        break;
      case 'circle':
        newObject = new fabric.Circle({
          left: pointer.x,
          top: pointer.y,
          radius: 50,
          fill: 'transparent',
          stroke: selectedColor,
          strokeWidth: brushSize,
          selectable: true,
          hasControls: true,
          hasBorders: true,
          lockUniScaling: false,
          lockRotation: false,
          lockMovementX: false,
          lockMovementY: false,
          transparentCorners: false,
          cornerColor: 'rgba(102,153,255,0.8)',
          cornerSize: 10,
          cornerStyle: 'circle',
          borderColor: 'rgba(102,153,255,0.8)',
          borderScaleFactor: 2
        });
        break;
      case 'triangle':
        newObject = new fabric.Triangle({
          left: pointer.x,
          top: pointer.y,
          width: 100,
          height: 100,
          fill: 'transparent',
          stroke: selectedColor,
          strokeWidth: brushSize,
          selectable: true,
          hasControls: true,
          hasBorders: true,
          lockUniScaling: false,
          lockRotation: false,
          lockMovementX: false,
          lockMovementY: false,
          transparentCorners: false,
          cornerColor: 'rgba(102,153,255,0.8)',
          cornerSize: 10,
          cornerStyle: 'circle',
          borderColor: 'rgba(102,153,255,0.8)',
          borderScaleFactor: 2
        });
        break;
      case 'line':
        newObject = new fabric.Line([pointer.x, pointer.y, pointer.x + 100, pointer.y], {
          stroke: selectedColor,
          strokeWidth: brushSize,
          selectable: true,
          hasControls: true,
          hasBorders: true,
          lockUniScaling: false,
          lockRotation: false,
          lockMovementX: false,
          lockMovementY: false,
          transparentCorners: false,
          cornerColor: 'rgba(102,153,255,0.8)',
          cornerSize: 10,
          cornerStyle: 'circle',
          borderColor: 'rgba(102,153,255,0.8)',
          borderScaleFactor: 2
        });
        break;
      default:
        return;
    }
    
    if (newObject) {
      canvas.add(newObject);
      canvas.setActiveObject(newObject);
      canvas.renderAll();
      
      // Save state and emit
      saveCanvasState();
      const currentShareId = shareId || urlShareId;
      if (socket && currentShareId) {
        socket.emit('draw', {
          shareId: currentShareId,
          drawingData: JSON.stringify(canvas.toJSON()),
          userId: user._id,
          username: user.username
        });
      }
    }
  };
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { shareId: urlShareId } = useParams();
  const { currentWhiteboard, userRole, shareId } = useSelector((state) => state.whiteboard);
  const { user } = useSelector((state) => state.auth);

  // Handle case where user accesses /whiteboard without shareId
  useEffect(() => {
    if (!urlShareId && !shareId) {
      // If no shareId in URL and no current whiteboard, redirect to dashboard
      toast.error('No whiteboard specified. Redirecting to dashboard...');
      navigate('/dashboard');
      return;
    }
    
    // If we have a shareId from Redux but not in URL, update the URL
    if (shareId && !urlShareId) {
      navigate(`/whiteboard/${shareId}`, { replace: true });
    }
  }, [urlShareId, shareId, navigate]);


  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const fabricCanvas = new fabric.Canvas(canvasRef.current, {
      width: window.innerWidth,
      height: window.innerHeight - 120, // Subtract header and toolbar height
      backgroundColor: '#ffffff',
      isDrawingMode: userRole !== 'viewer', // Disable drawing for viewers
      selection: userRole !== 'viewer', // Disable selection for viewers
      selectionColor: 'rgba(100, 100, 255, 0.3)',
      selectionLineWidth: 2,
      renderOnAddRemove: true, // Ensure canvas renders when objects are added/removed
      preserveObjectStacking: true, // Preserve object stacking order
      allowTouchScrolling: true,
      enableRetinaScaling: true,
      stopContextMenu: true,
      skipTargetFind: false
    });

    // Set brush properties after canvas is created
    fabricCanvas.freeDrawingBrush = new fabric.PencilBrush(fabricCanvas);
    fabricCanvas.freeDrawingBrush.color = selectedColor;
    fabricCanvas.freeDrawingBrush.width = brushSize;

    // Set initial cursor class
    const canvasContainer = canvasRef.current?.parentElement;
    if (canvasContainer) {
      canvasContainer.classList.add('cursor-pen'); // Default to pen tool cursor
    }

    // Add click event handler for shapes and text
    fabricCanvas.on('mouse:down', (e) => {
      // Only trigger text or shape placement when clicking empty canvas
      if (!e.target) {
        handleCanvasClick(e);
      }
    });

    
    // Add mouse down handler for other interactions
    fabricCanvas.on('mouse:down', (e) => {
      // Handle click outside to finish text editing
      const activeObject = fabricCanvas.getActiveObject();
      if (activeObject && activeObject.type === 'i-text' && activeObject.isEditing && !e.target) {
        activeObject.exitEditing();
        fabricCanvas.renderAll();
        
        // Save state after text editing
        saveCanvasState();
        const currentShareId = shareId || urlShareId;
        if (socket && currentShareId) {
          socket.emit('draw', {
            shareId: currentShareId,
            drawingData: JSON.stringify(fabricCanvas.toJSON()),
            userId: user._id,
            username: user.username
          });
        }
        return;
      }
      
      // Switch to select tool when clicking on objects
      if (e.target && selectedTool !== 'select') {
        handleToolChange('select');
      }
    });
    


    // Add text editing event handlers
    fabricCanvas.on('text:editing:entered', (e) => {
      if (e.target) {
        e.target.set('selectable', false);
        canvas.renderAll();
      }
    });

    fabricCanvas.on('text:editing:exited', (e) => {
      if (e.target) {
        e.target.set('selectable', true);
        canvas.renderAll();
        
        // Save state after text editing
        saveCanvasState();
        const currentShareId = shareId || urlShareId;
        if (socket && currentShareId) {
          socket.emit('draw', {
            shareId: currentShareId,
            drawingData: JSON.stringify(canvas.toJSON()),
            userId: user._id,
            username: user.username
          });
        }
      }
    });

    // Add double-click handler for text editing
    fabricCanvas.on('mouse:dblclick', (e) => {
      if (e.target && e.target.type === 'i-text') {
        e.target.enterEditing();
        canvas.renderAll();
      }
    });



    // Add object modification event handlers
    fabricCanvas.on('object:modified', (e) => {
      if (userRole !== 'viewer') {
        saveCanvasState();
        // Emit to other users
        if (socket && (shareId || urlShareId)) {
          const currentShareId = shareId || urlShareId;
          socket.emit('draw', {
            shareId: currentShareId,
            drawingData: JSON.stringify(fabricCanvas.toJSON()),
            userId: user._id,
            username: user.username
          });
        }
      }
    });

    fabricCanvas.on('object:moving', (e) => {
      if (userRole !== 'viewer') {
        fabricCanvas.renderAll();
      }
    });

    fabricCanvas.on('object:scaling', (e) => {
      if (userRole !== 'viewer') {
        fabricCanvas.renderAll();
      }
    });

    fabricCanvas.on('object:rotating', (e) => {
      if (userRole !== 'viewer') {
        fabricCanvas.renderAll();
      }
    });

    fabricCanvas.on('selection:created', (e) => {
      if (userRole !== 'viewer') {
        fabricCanvas.renderAll();
      }
    });

    fabricCanvas.on('selection:cleared', (e) => {
      if (userRole !== 'viewer') {
        fabricCanvas.renderAll();
      }
    });

    // Add object removal event handler
    fabricCanvas.on('object:removed', (e) => {
      if (userRole !== 'viewer') {
        saveCanvasState();
        const currentShareId = shareId || urlShareId;
        if (socket && currentShareId) {
          socket.emit('draw', {
            shareId: currentShareId,
            drawingData: JSON.stringify(fabricCanvas.toJSON()),
            userId: user._id,
            username: user.username
          });
        }
      }
    });

    // Ensure proper object controls when objects are selected
    fabricCanvas.on('selection:created', (e) => {
      if (userRole !== 'viewer' && e.selected && e.selected.length > 0) {
        e.selected.forEach(obj => {
          // Ensure all objects have proper controls
          obj.set({
            hasControls: true,
            hasBorders: true,
            lockUniScaling: false,
            lockRotation: false,
            lockMovementX: false,
            lockMovementY: false,
            transparentCorners: false,
            cornerColor: 'rgba(102,153,255,0.8)',
            cornerSize: 10,
            cornerStyle: 'circle',
            borderColor: 'rgba(102,153,255,0.8)',
            borderScaleFactor: 2
          });
        });
        fabricCanvas.renderAll();
        
        // Switch to select tool when any object is clicked
        if (e.selected && e.selected.length > 0 && selectedTool !== 'select') {
          handleToolChange('select');
        }
      }
    });

    setCanvas(fabricCanvas);

    // Process any pending draw events that arrived before canvas was ready
    if (window.pendingDrawEvents && window.pendingDrawEvents.length > 0) {
      const processPendingDrawEvent = (data) => {
        try {
          if (data.drawingData) {
            let parsedData = data.drawingData;
            if (typeof data.drawingData === 'string') {
              parsedData = JSON.parse(data.drawingData);
            }
            fabricCanvas.loadFromJSON(parsedData, () => {
              ensureObjectControls(fabricCanvas);
              recreateVideoElements(fabricCanvas);
              fabricCanvas.renderAll();
            });
          } else if (data.path) {
            const path = new fabric.Path(data.path.path, {
              stroke: data.path.stroke,
              strokeWidth: data.path.strokeWidth,
              fill: data.path.fill,
              selectable: false
            });
            fabricCanvas.add(path);
            fabricCanvas.renderAll();
          }
        } catch (error) {
          console.error('Failed to process pending draw event:', error);
        }
      };

      window.pendingDrawEvents.forEach(processPendingDrawEvent);
      window.pendingDrawEvents = []; // Clear the queue
    }

    return () => {
      fabricCanvas.dispose();
    };
  }, [userRole]);

  // Load drawing data when whiteboard is set
  useEffect(() => {
    const loadDrawingData = async () => {
      const currentShareId = shareId || urlShareId;
      if (!canvas || !currentShareId) return;

      try {
        const response = await whiteboardAPI.getDrawingData(currentShareId);
        
        // Check if we have drawing data in the response
        if (response.success && response.data && response.data.drawingData && canvas) {
          canvas.loadFromJSON(response.data.drawingData, () => {
            ensureObjectControls(canvas);
            recreateVideoElements(canvas);
            canvas.renderAll();
          });
        } else {
          // Try to load from localStorage as fallback
          const localData = localStorage.getItem(`whiteboard_${currentShareId}`);
          if (localData && canvas) {
            try {
              const parsedData = JSON.parse(localData);
              canvas.loadFromJSON(parsedData, () => {
                ensureObjectControls(canvas);
                recreateVideoElements(canvas);
                canvas.renderAll();
              });
            } catch (e) {
              console.error('❌ Failed to parse localStorage data:', e);
            }
          }
        }
      } catch (error) {
        console.error('❌ Failed to load drawing data:', error);
        
        // Try localStorage as fallback
        const localData = localStorage.getItem(`whiteboard_${currentShareId}`);
        if (localData && canvas) {
          try {
            const parsedData = JSON.parse(localData);
            canvas.loadFromJSON(parsedData, () => {
              ensureObjectControls(canvas);
              recreateVideoElements(canvas);
              canvas.renderAll();
            });
          } catch (e) {
            console.error('❌ Failed to parse localStorage data:', e);
          }
        }
      }
    };

    loadDrawingData();
  }, [canvas, shareId, urlShareId, currentWhiteboard]);

  // Load whiteboard from URL if shareId is provided
  useEffect(() => {
    const loadSharedWhiteboard = async () => {
      if (urlShareId && !currentWhiteboard) {
        try {
          const response = await whiteboardAPI.getWhiteboard(urlShareId);
          if (response.success) {
            // Set the whiteboard data in Redux store
            dispatch(setCurrentWhiteboard(response.data.whiteboard));
            dispatch(setUserRole(response.data.userRole));
            dispatch(setShareId(urlShareId));
            
            // No need to set participants separately since we're using whiteboard data directly

            // Join the whiteboard
            await whiteboardAPI.joinWhiteboard(urlShareId);
          }
        } catch (error) {
          console.error('Failed to load shared whiteboard:', error);
          toast.error('Failed to load whiteboard. Redirecting to dashboard...');
          navigate('/dashboard');
        }
      }
    };

    loadSharedWhiteboard();
  }, [urlShareId, currentWhiteboard, dispatch, navigate]);

  // Force refresh whiteboard data on component mount to ensure title is up-to-date
  useEffect(() => {
    const refreshWhiteboardData = async () => {
      const currentShareId = shareId || urlShareId;
      if (currentShareId && currentWhiteboard) {
        try {
          const response = await whiteboardAPI.getWhiteboard(currentShareId);
          if (response.success) {
            // Update the whiteboard data in Redux store with fresh data
            dispatch(setCurrentWhiteboard(response.data.whiteboard));
            dispatch(setUserRole(response.data.userRole));
          }
        } catch (error) {
          console.error('Failed to refresh whiteboard data:', error);
        }
      }
    };

    // Refresh data after a short delay to ensure any pending updates are processed
    const timeoutId = setTimeout(refreshWhiteboardData, 100);
    return () => clearTimeout(timeoutId);
  }, []); // Only run once on component mount

  // Show share popup for new whiteboards
  useEffect(() => {
    if (currentWhiteboard && userRole === 'owner') {
      // Check if this is a newly created whiteboard (no participants yet or only the owner)
      const isNew = !currentWhiteboard.participants || 
                   currentWhiteboard.participants.length === 0 ||
                   (currentWhiteboard.participants.length === 1 && 
                    currentWhiteboard.participants[0].userId === user?._id);
      
      if (isNew) {
        setIsNewWhiteboard(true);
        setShowSharePopup(true);
      }
    }
  }, [currentWhiteboard, userRole, user?._id]);

  // Handle page visibility changes to refresh data when user returns
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && (shareId || urlShareId)) {
        // User returned to the tab, refresh whiteboard data to ensure sync
        const refreshData = async () => {
          const currentShareId = shareId || urlShareId;
          try {
            // Refresh whiteboard data to ensure title is up-to-date
            const whiteboardResponse = await whiteboardAPI.getWhiteboard(currentShareId);
            if (whiteboardResponse.success) {
              dispatch(setCurrentWhiteboard(whiteboardResponse.data.whiteboard));
              dispatch(setUserRole(whiteboardResponse.data.userRole));
            }
            
            // Also refresh drawing data if canvas is available
            if (canvas) {
              const drawingResponse = await whiteboardAPI.getDrawingData(currentShareId);
              if (drawingResponse.success && drawingResponse.data && drawingResponse.data.drawingData && canvas) {
                canvas.loadFromJSON(drawingResponse.data.drawingData, () => {
                  ensureImageControls(canvas);
                  recreateVideoElements(canvas);
                  canvas.renderAll();
                });
              }
            }
          } catch (error) {
            console.error('❌ Failed to refresh data on visibility change:', error);
          }
        };
        refreshData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [canvas, shareId, urlShareId, dispatch]);

  // Periodic sync for viewers to ensure they stay in sync
  useEffect(() => {
    if (userRole === 'viewer' && canvas && (shareId || urlShareId)) {
      const syncInterval = setInterval(async () => {
        const currentShareId = shareId || urlShareId;
        try {
          // Refresh whiteboard data to ensure title is up-to-date
          const whiteboardResponse = await whiteboardAPI.getWhiteboard(currentShareId);
          if (whiteboardResponse.success) {
            dispatch(setCurrentWhiteboard(whiteboardResponse.data.whiteboard));
            dispatch(setUserRole(whiteboardResponse.data.userRole));
          }
          
          // Also sync drawing data
          const drawingResponse = await whiteboardAPI.getDrawingData(currentShareId);
          if (drawingResponse.success && drawingResponse.data && drawingResponse.data.drawingData && canvas) {
            // Only update if the data is different to avoid unnecessary re-renders
            const currentCanvasData = JSON.stringify(canvas.toJSON());
            const newCanvasData = JSON.stringify(drawingResponse.data.drawingData);
            
            if (currentCanvasData !== newCanvasData) {
              canvas.loadFromJSON(drawingResponse.data.drawingData, () => {
                ensureObjectControls(canvas);
                recreateVideoElements(canvas);
                canvas.renderAll();
              });
            }
          }
        } catch (error) {
          console.error('❌ Failed to sync data:', error);
        }
      }, 5000); // Sync every 5 seconds

      return () => clearInterval(syncInterval);
    }
  }, [userRole, canvas, shareId, urlShareId, dispatch]);

  // Periodic refresh of whiteboard data for all users to ensure title is up-to-date
  useEffect(() => {
    if ((shareId || urlShareId) && currentWhiteboard) {
      const refreshInterval = setInterval(async () => {
        const currentShareId = shareId || urlShareId;
        try {
          const response = await whiteboardAPI.getWhiteboard(currentShareId);
          if (response.success) {
            // Only update if the title has changed to avoid unnecessary re-renders
            if (response.data.whiteboard.title !== currentWhiteboard.title) {
              dispatch(setCurrentWhiteboard(response.data.whiteboard));
              dispatch(setUserRole(response.data.userRole));
            }
          }
        } catch (error) {
          console.error('❌ Failed to refresh whiteboard data:', error);
        }
      }, 10000); // Refresh every 10 seconds

      return () => clearInterval(refreshInterval);
    }
  }, [shareId, urlShareId, currentWhiteboard, dispatch]);

  // Refresh whiteboard data when window gains focus
  useEffect(() => {
    const handleFocus = () => {
      const currentShareId = shareId || urlShareId;
      if (currentShareId && currentWhiteboard) {
        const refreshData = async () => {
          try {
            const response = await whiteboardAPI.getWhiteboard(currentShareId);
            if (response.success) {
              // Only update if the title has changed to avoid unnecessary re-renders
              if (response.data.whiteboard.title !== currentWhiteboard.title) {
                dispatch(setCurrentWhiteboard(response.data.whiteboard));
                dispatch(setUserRole(response.data.userRole));
              }
            }
          } catch (error) {
            console.error('Failed to refresh whiteboard data on focus:', error);
          }
        };
        
        // Refresh data after a short delay to ensure any pending updates are processed
        setTimeout(refreshData, 100);
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [shareId, urlShareId, currentWhiteboard, dispatch]);

  // Cleanup stale cursors
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      const staleThreshold = 10000; // 10 seconds
      
      setOtherUserCursors(prev => {
        const newCursors = {};
        Object.keys(prev).forEach(userId => {
          if (now - prev[userId].lastSeen < staleThreshold) {
            newCursors[userId] = prev[userId];
          }
        });
        return newCursors;
      });
    }, 5000); // Check every 5 seconds

    return () => clearInterval(cleanupInterval);
  }, []);

  // Initialize socket connection
  useEffect(() => {
    const currentShareId = shareId || urlShareId;
    
    // Prevent multiple connections or invalid states
    if (!currentWhiteboard || !user || !currentShareId) {
      return;
    }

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
        shareId: currentShareId,
        userId: user._id,
        username: user.username
      },
      transports: ['websocket', 'polling'], // Allow fallback to polling
      autoConnect: true,
      forceNew: false, // Prevent creating new connections unnecessarily
      timeout: 20000,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      maxReconnectionAttempts: 10
    });

    setSocket(socketConnection);

    // Socket connection event handlers
    socketConnection.on('connect', () => {
      setSocketConnected(true);
      
      // Join whiteboard room after connection is established
      socketConnection.emit('join-whiteboard', {
        shareId: currentShareId,
        userId: user._id,
        username: user.username
      });
    });

    socketConnection.on('disconnect', (reason) => {
      setSocketConnected(false);
      
      // Show appropriate message based on disconnect reason
      if (reason === 'io server disconnect') {
        toast.error('Server disconnected. Please refresh the page to reconnect.');
      } else if (reason === 'io client disconnect') {
        // Client initiated disconnect - no action needed
      } else {
        toast.error('Connection lost. Please refresh the page to reconnect.');
      }
    });

    socketConnection.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error);
      setSocketConnected(false);
      toast.error('Failed to connect to collaboration server. Please refresh the page.');
    });

    socketConnection.on('reconnect', (attemptNumber) => {
      setSocketConnected(true);
      toast.success('Reconnected to collaboration server');
      
      // Refresh whiteboard data after reconnection to ensure title is up-to-date
      const refreshWhiteboardData = async () => {
        const currentShareId = shareId || urlShareId;
        if (currentShareId) {
          try {
            const response = await whiteboardAPI.getWhiteboard(currentShareId);
            if (response.success) {
              dispatch(setCurrentWhiteboard(response.data.whiteboard));
              dispatch(setUserRole(response.data.userRole));
            }
          } catch (error) {
            console.error('Failed to refresh whiteboard data after reconnect:', error);
          }
        }
      };
      
      // Refresh data after a short delay to ensure connection is stable
      setTimeout(refreshWhiteboardData, 500);
    });

    // Add heartbeat to keep connection alive
    const heartbeat = setInterval(() => {
      if (socketConnection.connected) {
        socketConnection.emit('heartbeat', { shareId: currentShareId });
      }
    }, 30000); // Send heartbeat every 30 seconds

    // Note: user-joined and user-left events are now replaced with participant-joined and participant-left
    // which only trigger for actual participants, not just socket connections

    socketConnection.on('draw', (data) => {
      
      if (data.userId !== user._id) {
        // Queue the drawing event if canvas is not ready
        if (!canvas) {
          // Store draw events to apply when canvas is ready
          if (!window.pendingDrawEvents) {
            window.pendingDrawEvents = [];
          }
          window.pendingDrawEvents.push(data);
          return;
        }
        
        // Process draw events for real-time updates
        try {
          if (data.drawingData) {
            // Parse drawing data if it's a string
            let parsedData = data.drawingData;
            if (typeof data.drawingData === 'string') {
              parsedData = JSON.parse(data.drawingData);
            }
            
            // Load complete canvas state
            canvas.loadFromJSON(parsedData, () => {
              ensureObjectControls(canvas);
              recreateVideoElements(canvas);
              canvas.renderAll();
            });
          } else if (data.path) {
            // Handle individual path data
            const path = new fabric.Path(data.path.path, {
              stroke: data.path.stroke,
              strokeWidth: data.path.strokeWidth,
              fill: data.path.fill,
              selectable: false
            });
            canvas.add(path);
            canvas.renderAll();
          }
        } catch (error) {
          console.error('❌ Failed to handle drawing data:', error);
        }
      }
    });

    // Cursor tracking events
    socketConnection.on('cursor-move', (data) => {
      if (data.userId !== user._id) {
        setOtherUserCursors(prev => ({
          ...prev,
          [data.userId]: {
            ...prev[data.userId],
            position: data.position,
            username: data.username,
            isDrawing: false,
            lastSeen: Date.now()
          }
        }));
      }
    });

    socketConnection.on('cursor-down', (data) => {
      if (data.userId !== user._id) {
        setOtherUserCursors(prev => ({
          ...prev,
          [data.userId]: {
            ...prev[data.userId],
            position: data.position,
            username: data.username,
            isDrawing: true,
            lastSeen: Date.now()
          }
        }));
      }
    });

    socketConnection.on('cursor-up', (data) => {
      if (data.userId !== user._id) {
        setOtherUserCursors(prev => ({
          ...prev,
          [data.userId]: {
            ...prev[data.userId],
            position: data.position,
            username: data.username,
            isDrawing: false,
            lastSeen: Date.now()
          }
        }));
      }
    });

    socketConnection.on('user-left', (data) => {
      // Remove cursor when user leaves
      setOtherUserCursors(prev => {
        const newCursors = { ...prev };
        delete newCursors[data.userId];
        return newCursors;
      });
    });

    socketConnection.on('clear-canvas', (data) => {
      if (canvas) {
        canvas.clear();
        canvas.backgroundColor = '#ffffff';
        canvas.renderAll();
        
        // Clear localStorage backup as well
        const currentShareId = shareId || urlShareId;
        if (currentShareId) {
          localStorage.removeItem(`whiteboard_${currentShareId}`);
        }
        
        // Show notification if not from current user
        if (data.userId !== user._id) {
          toast.success('Canvas was cleared by another user');
        }
      }
    });

    socketConnection.on('clear-canvas-error', (data) => {
      console.error('❌ Clear canvas error:', data);
      toast.error(data.error || 'Failed to clear canvas');
    });

    socketConnection.on('whiteboard-deleted', (data) => {
      toast.error(`${data.message}`);
      
      // Redirect to dashboard after whiteboard is deleted
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    });

    socketConnection.on('whiteboard-renamed', (data) => {
      toast.success(`Whiteboard renamed from "${data.oldTitle}" to "${data.newTitle}" by ${data.renamedBy}`);
      
      // Update the current whiteboard title in Redux
      dispatch(setCurrentWhiteboard({
        ...currentWhiteboard,
        title: data.newTitle
      }));
    });



    // Listen for join requests (only for owners)
    socketConnection.on('join-request', (data) => {
      if (userRole === 'owner') {
        handleJoinRequest(data);
      }
    });

    // Listen for join request accepted events
    socketConnection.on('join-request-accepted', (data) => {
      if (data.userId === user._id) {
        // Prevent duplicate toasts by checking if we already processed this event
        const eventKey = `join-accepted-${currentShareId}-${data.userId}-${data.timestamp || Date.now()}`;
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
          
          // Refresh the whiteboard data to get updated participants
          const refreshWhiteboard = async () => {
            try {
              const response = await whiteboardAPI.getWhiteboard(shareId || urlShareId);
              if (response.success) {
                dispatch(setCurrentWhiteboard(response.data.whiteboard));
              }
            } catch (error) {
              console.error('Failed to refresh whiteboard after join acceptance:', error);
            }
          };
          refreshWhiteboard();
        }
      }
    });

    // Listen for join request denied events
    socketConnection.on('join-request-denied', (data) => {
      if (data.userId === user._id) {
        // Prevent duplicate toasts
        const eventKey = `join-denied-${data.userId}-${Date.now()}`;
        if (!window.processedJoinEvents) {
          window.processedJoinEvents = new Set();
        }
        
        if (!window.processedJoinEvents.has(eventKey)) {
          window.processedJoinEvents.add(eventKey);
          toast.error('Your join request was denied');
          navigate('/dashboard');
        }
      }
    });

    // Listen for participant joined events (when someone actually becomes a participant)
    socketConnection.on('participant-joined', (data) => {
      // Only show notification if it's not the current user
      if (data.userId !== user._id) {
        toast.success(`${data.username} joined the whiteboard`);
      }
    });

    // Listen for participant left events (when someone actually leaves)
    socketConnection.on('participant-left', (data) => {
      // Only show notification if it's not the current user
      if (data.userId !== user._id) {
        toast.success(`${data.username} left the whiteboard`);
      }
    });

    // Listen for participants list updates (real-time active participants)
    socketConnection.on('participants-updated', (data) => {
      // Update the participants list in Redux store
      dispatch(updateActiveParticipants(data.participants));
      setParticipantsLoading(false);
    });

    // Listen for permissions updates
    socketConnection.on('permissions-updated', (data) => {
      toast.success(data.message || 'Permissions have been updated');
      
      // Update the current whiteboard with the new participants data
      if (currentWhiteboard) {
        const updatedWhiteboard = {
          ...currentWhiteboard,
          participants: data.participants
        };
        dispatch(setCurrentWhiteboard(updatedWhiteboard));
      }
      
      // Also refresh whiteboard data to get updated participant roles
      const refreshWhiteboardData = async () => {
        try {
          const response = await whiteboardAPI.getWhiteboard(currentShareId);
          if (response.success) {
            dispatch(setCurrentWhiteboard(response.data.whiteboard));
            dispatch(setUserRole(response.data.userRole));
          }
        } catch (error) {
          console.error('Error refreshing whiteboard data after permissions update:', error);
        }
      };
      
      refreshWhiteboardData();
    });

    // Request current active participants when joining
    setParticipantsLoading(true);
    // Small delay to ensure socket is fully connected
    setTimeout(() => {
      socketConnection.emit('get-active-participants', { shareId: currentShareId });
    }, 500);

    // Cleanup stale event tracking every 30 seconds
    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      const staleThreshold = 10000; // 10 seconds
      
      Object.keys(lastUserEventRef.current).forEach(key => {
        if (now - lastUserEventRef.current[key] > staleThreshold) {
          delete lastUserEventRef.current[key];
        }
      });
      
      // Clean up processed join events (keep only last 5 minutes)
      if (window.processedJoinEvents) {
        const joinEventsToRemove = [];
        window.processedJoinEvents.forEach(eventKey => {
          const eventTime = parseInt(eventKey.split('-').pop());
          if (now - eventTime > 300000) { // 5 minutes
            joinEventsToRemove.push(eventKey);
          }
        });
        joinEventsToRemove.forEach(key => window.processedJoinEvents.delete(key));
      }
    }, 30000);
    
    return () => {
      if (socketConnection && socketConnection.connected) {
        socketConnection.disconnect();
      }
      // Clear user event tracking
      lastUserEventRef.current = {};
      clearInterval(cleanupInterval);
      clearInterval(heartbeat); // Clear heartbeat on cleanup
    };
  }, [currentWhiteboard?.shareId, user?._id]); // Only reconnect when these core identifiers change

  // Handle cursor tracking toggle
  useEffect(() => {
    if (!canvas || !socket) return;
    
    const currentShareId = shareId || urlShareId;
    if (!currentShareId) return;

    // Re-attach cursor tracking events when isTrackingCursor changes
    const handleMouseMove = (e) => {
      if (socket && currentShareId && isTrackingCursor && selectedTool !== 'eraser' && selectedTool !== 'text' && selectedTool !== 'rectangle' && selectedTool !== 'circle' && selectedTool !== 'triangle' && selectedTool !== 'line') {
        const pointer = canvas.getPointer(e.e);
        const now = Date.now();
        const lastEmit = cursorThrottleRef.current.move || 0;
        
        if (now - lastEmit > 50) {
          socket.emit('cursor-move', {
            shareId: currentShareId,
            position: { x: pointer.x, y: pointer.y },
            userId: user._id,
            username: user.username
          });
          cursorThrottleRef.current.move = now;
        }
      }
    };

    const handleMouseDown = (e) => {
      if (socket && currentShareId && isTrackingCursor && selectedTool !== 'eraser' && selectedTool !== 'text' && selectedTool !== 'rectangle' && selectedTool !== 'circle' && selectedTool !== 'triangle' && selectedTool !== 'line') {
        const pointer = canvas.getPointer(e.e);
        socket.emit('cursor-down', {
          shareId: currentShareId,
          position: { x: pointer.x, y: pointer.y },
          userId: user._id,
          username: user.username
        });
        cursorThrottleRef.current.down = Date.now();
      }
    };

    const handleMouseUp = (e) => {
      if (socket && currentShareId && isTrackingCursor && selectedTool !== 'eraser' && selectedTool !== 'text' && selectedTool !== 'rectangle' && selectedTool !== 'circle' && selectedTool !== 'triangle' && selectedTool !== 'line') {
        const pointer = canvas.getPointer(e.e);
        socket.emit('cursor-up', {
          shareId: currentShareId,
          position: { x: pointer.x, y: pointer.y },
          userId: user._id,
          username: user.username
        });
        cursorThrottleRef.current.up = Date.now();
      }
    };

    // Remove existing event listeners
    canvas.off('mouse:move', handleMouseMove);
    canvas.off('mouse:down', handleMouseDown);
    canvas.off('mouse:up', handleMouseUp);

    // Add new event listeners
    canvas.on('mouse:move', handleMouseMove);
    canvas.on('mouse:down', handleMouseDown);
    canvas.on('mouse:up', handleMouseUp);

    // Also track mouse movement on the canvas container for better coverage
    const canvasContainer = canvasRef.current?.parentElement;
    const handleContainerMouseMove = (e) => {
      if (socket && currentShareId && isTrackingCursor) {
        const rect = canvasContainer.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const now = Date.now();
        const lastEmit = cursorThrottleRef.current.move || 0;
        
        if (now - lastEmit > 50) {
          socket.emit('cursor-move', {
            shareId: currentShareId,
            position: { x, y },
            userId: user._id,
            username: user.username
          });
          cursorThrottleRef.current.move = now;
        }
      }
    };

    if (canvasContainer) {
      canvasContainer.addEventListener('mousemove', handleContainerMouseMove);
    }

    return () => {
      canvas.off('mouse:move', handleMouseMove);
      canvas.off('mouse:down', handleMouseDown);
      canvas.off('mouse:up', handleMouseUp);
      
      if (canvasContainer) {
        canvasContainer.removeEventListener('mousemove', handleContainerMouseMove);
      }
    };
  }, [canvas, socket, isTrackingCursor, selectedTool, shareId, urlShareId, user._id, user.username]);

  // Custom eraser functionality
  useEffect(() => {
    if (!canvas || selectedTool !== 'eraser') return;

    let isErasing = false;
    let erasedObjects = [];
    
    // Change cursor to indicate eraser mode
    canvas.defaultCursor = 'crosshair';
    
    // Ensure eraser cursor class is applied
    const canvasContainer = canvasRef.current?.parentElement;
    if (canvasContainer) {
      canvasContainer.classList.remove('cursor-pen', 'cursor-text', 'cursor-select', 'cursor-shape', 'cursor-media');
      canvasContainer.classList.add('cursor-eraser');
    }

    const handleEraserMouseDown = (e) => {
      if (selectedTool !== 'eraser') return;
      e.e.stopPropagation(); // Prevent event bubbling
      isErasing = true;
      erasedObjects = [];
    };

    const handleEraserMouseMove = (e) => {
      if (!isErasing || selectedTool !== 'eraser') return;
      e.e.stopPropagation(); // Prevent event bubbling
      
      const pointer = canvas.getPointer(e.e);
      const eraserRadius = brushSize * 2;
      
      // Find objects that intersect with the eraser
      const objects = canvas.getObjects();
      objects.forEach(obj => {
        // Only erase drawing paths, not images, shapes, or text
        if (obj.type === 'path' && !obj.data?.type) {
          const objBounds = obj.getBoundingRect();
          
          // Check if the eraser circle intersects with the object bounds
          const centerX = objBounds.left + objBounds.width / 2;
          const centerY = objBounds.top + objBounds.height / 2;
          
          // Calculate distance from eraser center to object center
          const distance = Math.sqrt(
            Math.pow(pointer.x - centerX, 2) + Math.pow(pointer.y - centerY, 2)
          );
          
          // Check if eraser circle overlaps with object bounds
          const closestX = Math.max(objBounds.left, Math.min(pointer.x, objBounds.left + objBounds.width));
          const closestY = Math.max(objBounds.top, Math.min(pointer.y, objBounds.top + objBounds.height));
          
          const distanceToClosest = Math.sqrt(
            Math.pow(pointer.x - closestX, 2) + Math.pow(pointer.y - closestY, 2)
          );
          
          if (distanceToClosest < eraserRadius && !erasedObjects.includes(obj)) {
            erasedObjects.push(obj);
            canvas.remove(obj);
          }
        }
      });
      
      canvas.renderAll();
    };

    const handleEraserMouseUp = (e) => {
      if (selectedTool !== 'eraser') return;
      e.e.stopPropagation(); // Prevent event bubbling
      isErasing = false;
      
      // Save state if objects were erased
      if (erasedObjects.length > 0) {
        // Save state directly here since saveCanvasState might not be available
        const currentShareId = shareId || urlShareId;
        if (currentShareId) {
          try {
            const canvasData = canvas.toJSON();
            localStorage.setItem(`whiteboard_${currentShareId}`, JSON.stringify(canvasData));
          } catch (error) {
            console.error('Failed to save canvas state:', error);
          }
        }
        
        // Emit to other users
        if (socket && currentShareId) {
          socket.emit('draw', {
            shareId: currentShareId,
            drawingData: JSON.stringify(canvas.toJSON()),
            userId: user._id,
            username: user.username
          });
        }
      }
    };

    // Add eraser event listeners with higher priority
    canvas.on('mouse:down', handleEraserMouseDown);
    canvas.on('mouse:move', handleEraserMouseMove);
    canvas.on('mouse:up', handleEraserMouseUp);

    return () => {
      canvas.off('mouse:down', handleEraserMouseDown);
      canvas.off('mouse:move', handleEraserMouseMove);
      canvas.off('mouse:up', handleEraserMouseUp);
      
      // Restore appropriate cursor when eraser is deselected
      if (selectedTool !== 'eraser') {
        const canvasContainer = canvasRef.current?.parentElement;
        if (canvasContainer) {
          canvasContainer.classList.remove('cursor-eraser');
          // Add back the appropriate cursor class based on selected tool
          switch (selectedTool) {
            case 'pen':
              canvasContainer.classList.add('cursor-pen');
              break;
            case 'text':
              canvasContainer.classList.add('cursor-text');
              break;
            case 'select':
              canvasContainer.classList.add('cursor-select');
              break;
            case 'rectangle':
            case 'circle':
            case 'triangle':
            case 'line':
              canvasContainer.classList.add('cursor-shape');
              break;
            case 'image':
            case 'video':
              canvasContainer.classList.add('cursor-media');
              break;
            default:
              canvasContainer.classList.add('cursor-select');
          }
        }
      }
    };
  }, [canvas, selectedTool, brushSize, socket, shareId, urlShareId, user._id, user.username]);

  // Save canvas state function - moved outside useEffect for global access
  const saveCanvasState = async () => {
    const currentShareId = shareId || urlShareId;
    if (!canvas || !currentShareId) return;
    
    try {
      const canvasData = canvas.toJSON();
      
      // Save to database
      await whiteboardAPI.updateDrawingData(currentShareId, canvasData);
      
      // Also save to localStorage as backup
      localStorage.setItem(`whiteboard_${currentShareId}`, JSON.stringify(canvasData));
    } catch (error) {
      console.error('Failed to save canvas state:', error);
      
      // If database save fails, at least save to localStorage
      try {
        const canvasData = canvas.toJSON();
        localStorage.setItem(`whiteboard_${currentShareId}`, JSON.stringify(canvasData));
      } catch (localError) {
        console.error('Failed to save to localStorage:', localError);
      }
    }
  };

  // Handle canvas drawing events
  useEffect(() => {
    const currentShareId = shareId || urlShareId;
    if (!canvas || !socket || !currentShareId) return;

    let drawingTimeout;
    let lastEmitTime = 0;
    const EMIT_THROTTLE = 100; // milliseconds

    const handlePathCreated = (e) => {
      // Check if user has permission to draw
      if (userRole === 'viewer') {
        // Remove the path that was just created
        canvas.remove(e.path);
        canvas.renderAll();
        toast.error('Viewers cannot draw on the whiteboard');
        return;
      }

      const currentTime = Date.now();
      
      // Throttle emissions to prevent spam
      if (currentTime - lastEmitTime < EMIT_THROTTLE) {
        return;
      }
      lastEmitTime = currentTime;

      const path = e.path;
      
      // Emit individual path for immediate response
      if (socket && currentShareId) {
        socket.emit('draw', {
          shareId: currentShareId,
          path: {
            path: path.path,
            stroke: path.stroke,
            strokeWidth: path.strokeWidth,
            fill: path.fill
          },
          userId: user._id,
          username: user.username
        });
      }

      // Debounce complete canvas state emission and database save
      clearTimeout(drawingTimeout);
      drawingTimeout = setTimeout(() => {
        const canvasData = canvas.toJSON();
        if (socket && currentShareId) {
          socket.emit('draw', {
            shareId: currentShareId,
            drawingData: JSON.stringify(canvasData),
            userId: user._id,
            username: user.username
          });
        }
        
        // Save to database
        saveCanvasState();
      }, 300);
    };

    canvas.on('path:created', handlePathCreated);

    return () => {
      canvas.off('path:created', handlePathCreated);
    };
  }, [canvas, socket, currentWhiteboard, user, saveCanvasState]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (canvas) {
        canvas.setDimensions({
          width: window.innerWidth,
          height: window.innerHeight - 60 // Subtract header height
        });
        canvas.renderAll();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [canvas]);

  // Handle keyboard events for text editing
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!canvas) return;
      
      const activeObject = canvas.getActiveObject();
      if (!activeObject || activeObject.type !== 'i-text') return;
      
      // Handle Enter key to finish editing
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        activeObject.exitEditing();
        canvas.renderAll();
        
        // Save state after text editing
        saveCanvasState();
        const currentShareId = shareId || urlShareId;
        if (socket && currentShareId) {
          socket.emit('draw', {
            shareId: currentShareId,
            drawingData: JSON.stringify(canvas.toJSON()),
            userId: user._id,
            username: user.username
          });
        }
      }
      
      // Handle Escape key to cancel editing
      if (e.key === 'Escape') {
        e.preventDefault();
        activeObject.exitEditing();
        canvas.renderAll();
      }
      
      // Handle Tab key to finish editing
      if (e.key === 'Tab') {
        e.preventDefault();
        activeObject.exitEditing();
        canvas.renderAll();
        
        // Save state after text editing
        saveCanvasState();
        const currentShareId = shareId || urlShareId;
        if (socket && currentShareId) {
          socket.emit('draw', {
            shareId: currentShareId,
            drawingData: JSON.stringify(canvas.toJSON()),
            userId: user._id,
            username: user.username
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canvas, socket, shareId, urlShareId, user._id, user.username, saveCanvasState]);

  // Update cursor class when selected tool changes
  useEffect(() => {
    if (canvas && canvasRef.current) {
      const canvasContainer = canvasRef.current.parentElement;
      if (canvasContainer) {
        // Remove all cursor classes
        canvasContainer.classList.remove('cursor-pen', 'cursor-eraser', 'cursor-text', 'cursor-select', 'cursor-shape', 'cursor-media');
        
        // Add the appropriate cursor class based on selected tool
        switch (selectedTool) {
          case 'pen':
            canvasContainer.classList.add('cursor-pen');
            break;
          case 'eraser':
            canvasContainer.classList.add('cursor-eraser');
            break;
          case 'text':
            canvasContainer.classList.add('cursor-text');
            break;
          case 'select':
            canvasContainer.classList.add('cursor-select');
            break;
          case 'rectangle':
          case 'circle':
          case 'triangle':
          case 'line':
            canvasContainer.classList.add('cursor-shape');
            break;
          case 'image':
          case 'video':
            canvasContainer.classList.add('cursor-media');
            break;
          default:
            canvasContainer.classList.add('cursor-select');
        }
      }
    }
  }, [selectedTool, canvas]);

  const handleClearCanvas = async () => {
    const currentShareId = shareId || urlShareId;
    
    if (!currentShareId) {
      toast.error('No whiteboard to clear');
      return;
    }

    // Show confirmation dialog
    if (!window.confirm('Are you sure you want to clear the entire canvas? This action cannot be undone.')) {
      return;
    }

    try {
      // Clear local canvas immediately for better UX
      if (canvas) {
        canvas.clear();
        canvas.backgroundColor = '#ffffff';
        canvas.renderAll();
      }

      // Clean up video containers
      if (window.videoCleanupFunctions) {
        window.videoCleanupFunctions.forEach(cleanup => cleanup());
        window.videoCleanupFunctions = [];
      }

      // Clear from database via API
      await whiteboardAPI.clearCanvas(currentShareId);
      
      // Also emit socket event for real-time sync
      if (socket && currentShareId) {
        socket.emit('clear-canvas', {
          shareId: currentShareId,
          userId: user._id
        });
      }

      // Clear localStorage backup
      localStorage.removeItem(`whiteboard_${currentShareId}`);
      
      toast.success('Canvas cleared successfully');
    } catch (error) {
      console.error('❌ Failed to clear canvas:', error);
      toast.error('Failed to clear canvas. Please try again.');
      
      // If API call failed, reload the canvas from database
      try {
        const response = await whiteboardAPI.getDrawingData(currentShareId);
        if (response.success && response.data && response.data.drawingData && canvas) {
          canvas.loadFromJSON(response.data.drawingData, () => {
            ensureObjectControls(canvas);
            canvas.renderAll();
          });
        }
      } catch (reloadError) {
        console.error('❌ Failed to reload canvas after clear failure:', reloadError);
      }
    }
  };

  const handleShowDeletePopup = () => {
    setShowDeletePopup(true);
  };

  const handleCloseDeletePopup = () => {
    setShowDeletePopup(false);
  };

  const handleShowEndSessionPopup = () => {
    setShowEndSessionPopup(true);
  };

  const handleCloseEndSessionPopup = () => {
    setShowEndSessionPopup(false);
  };

  const handleEndSession = async () => {
    const currentShareId = shareId || urlShareId;
    try {
      // Leave the whiteboard session (remove user from participants)
      await whiteboardAPI.leaveWhiteboard(currentShareId);
      toast.success('Session ended successfully');
      navigate('/dashboard');
    } catch (error) {
      console.error('❌ Failed to end session:', error);
      toast.error(error.response?.data?.message || 'Failed to end session');
    }
  };

  const handleEndWhiteboard = async () => {
    const currentShareId = shareId || urlShareId;
    try {
      await whiteboardAPI.endWhiteboard(currentShareId);
      toast.success('Whiteboard deleted successfully');
      
      // Dispatch custom event to notify dashboard to refresh data
      window.dispatchEvent(new CustomEvent('whiteboard-deleted', {
        detail: { shareId: currentShareId }
      }));
      
      navigate('/dashboard');
    } catch (error) {
      console.error('❌ Failed to delete whiteboard:', error);
      toast.error(error.response?.data?.message || 'Failed to delete whiteboard');
    }
  };

  const handleStartEditingTitle = async () => {
    if (userRole === 'owner') {
      // Refresh whiteboard data before editing to ensure we have the latest title
      const currentShareId = shareId || urlShareId;
      if (currentShareId) {
        try {
          const response = await whiteboardAPI.getWhiteboard(currentShareId);
          if (response.success) {
            dispatch(setCurrentWhiteboard(response.data.whiteboard));
            dispatch(setUserRole(response.data.userRole));
            setEditingTitle(response.data.whiteboard.title || '');
          } else {
            setEditingTitle(currentWhiteboard?.title || '');
          }
        } catch (error) {
          console.error('Failed to refresh whiteboard data before editing:', error);
          setEditingTitle(currentWhiteboard?.title || '');
        }
      } else {
        setEditingTitle(currentWhiteboard?.title || '');
      }
      setIsEditingTitle(true);
    }
  };

  const handleSaveTitle = async () => {
    if (!editingTitle || editingTitle.trim() === '') {
      toast.error('Please enter a title');
      return;
    }

    const currentShareId = shareId || urlShareId;
    try {
      await whiteboardAPI.renameWhiteboard(currentShareId, editingTitle.trim());
      
      // Update local state if this whiteboard is in Redux store
      if (currentWhiteboard) {
        dispatch(setCurrentWhiteboard({
          ...currentWhiteboard,
          title: editingTitle.trim()
        }));
      }
      
      toast.success('Whiteboard renamed successfully');
      setIsEditingTitle(false);
      setEditingTitle('');
    } catch (error) {
      console.error('❌ Failed to rename whiteboard:', error);
      toast.error(error.response?.data?.message || 'Failed to rename whiteboard');
    }
  };

  const handleCancelEditTitle = () => {
    setIsEditingTitle(false);
    setEditingTitle('');
  };

  const handleJoinRequest = (request) => {
    setJoinRequests(prev => [...prev, request]);
    setShowJoinRequestPopup(true);
  };

  const handleAcceptJoinRequest = async (request) => {
    try {
      // Prevent duplicate processing
      if (isAcceptingJoinRequest) {
        return;
      }
      
      setIsAcceptingJoinRequest(true);
      
      // Accept the join request
      await whiteboardAPI.acceptJoinRequest(shareId || urlShareId, request.userId);
      
      // Don't show toast here as it will be shown by socket event
      // toast.success(`${request.username} joined the whiteboard`);
      
      // Refresh the whiteboard data to get updated participants
      const response = await whiteboardAPI.getWhiteboard(shareId || urlShareId);
      if (response.success) {
        dispatch(setCurrentWhiteboard(response.data.whiteboard));
      }
      
      // Remove the request from the list
      setJoinRequests(prev => prev.filter(r => r.userId !== request.userId));
      if (joinRequests.length === 1) {
        setShowJoinRequestPopup(false);
      }
      
      // Reset the flag after a short delay to allow socket events to settle
      setTimeout(() => {
        setIsAcceptingJoinRequest(false);
      }, 1000);
    } catch (error) {
      console.error('Failed to accept join request:', error);
      toast.error('Failed to accept join request');
      setIsAcceptingJoinRequest(false);
    }
  };

  const handleDenyJoinRequest = async (request) => {
    try {
      // Deny the join request
      await whiteboardAPI.denyJoinRequest(shareId || urlShareId, request.userId);
      toast.success(`${request.username} was denied access`);
      
      // Remove the request from the list
      setJoinRequests(prev => prev.filter(r => r.userId !== request.userId));
      if (joinRequests.length === 1) {
        setShowJoinRequestPopup(false);
      }
    } catch (error) {
      console.error('Failed to deny join request:', error);
      toast.error('Failed to deny join request');
    }
  };

  const handleShare = () => {
    const currentShareId = shareId || urlShareId || currentWhiteboard?.shareId;
    const shareUrl = `${window.location.origin}/whiteboard/${currentShareId}`;

    navigator.clipboard.writeText(shareUrl);
    toast.success('Share link copied to clipboard!');
  };

  const handleShowSharePopup = () => {
    setShowSharePopup(true);
  };

  const handleCloseSharePopup = () => {
    setShowSharePopup(false);
  };

  const handleShowAddPeoplePopup = () => {
    setShowAddPeoplePopup(true);
    setShowSharePopup(false);
  };

  const handleCloseAddPeoplePopup = () => {
    setShowAddPeoplePopup(false);
    setInviteEmail('');
  };

  const handleCopyLink = () => {
    const currentShareId = shareId || urlShareId || currentWhiteboard?.shareId;
    const shareUrl = `${window.location.origin}/join/${currentShareId}`;
    navigator.clipboard.writeText(shareUrl);
    toast.success('Link copied to clipboard!');
  };

  const handleInviteUser = async () => {
    if (!inviteEmail.trim()) {
      toast.error('Please enter an email address');
      return;
    }

    try {
      // Here you would typically call your API to invite the user
      // For now, we'll just show a success message
      toast.success(`Invitation sent to ${inviteEmail}`);
      setInviteEmail('');
      setShowAddPeoplePopup(false);
    } catch (error) {
      toast.error('Failed to send invitation');
      console.error('Error inviting user:', error);
    }
  };



  const handleToggleParticipantPermissions = async (participantId) => {
    try {
      const response = await whiteboardAPI.toggleParticipantPermissions(shareId, participantId);
      
      if (response.success) {
        toast.success(response.message);
        
        // Update the current whiteboard with the new participants data
        if (currentWhiteboard) {
          const updatedWhiteboard = {
            ...currentWhiteboard,
            participants: response.data.participants
          };
          dispatch(setCurrentWhiteboard(updatedWhiteboard));
        }
        
        // Also refresh whiteboard data to get updated participant roles
        const whiteboardResponse = await whiteboardAPI.getWhiteboard(shareId);
        if (whiteboardResponse.success) {
          dispatch(setCurrentWhiteboard(whiteboardResponse.data.whiteboard));
          dispatch(setUserRole(whiteboardResponse.data.userRole));
        }
      } else {
        toast.error(response.message || 'Failed to toggle participant permissions');
      }
    } catch (error) {
      console.error('Error toggling participant permissions:', error);
      toast.error('Failed to toggle participant permissions');
    }
  };

  const { isLoading } = useSelector((state) => state.whiteboard);

  if (isLoading || (!currentWhiteboard && urlShareId)) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-secondary-600">Loading whiteboard...</p>
        </div>
      </div>
    );
  }

  if (!currentWhiteboard && !urlShareId) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-secondary-600">No whiteboard found. Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-white flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-secondary-200 px-6 py-3 flex items-center justify-between h-15">
        <div className="flex items-center space-x-4">
          {isEditingTitle ? (
            <div className="flex flex-col">
              <input
                type="text"
                value={editingTitle}
                onChange={(e) => setEditingTitle(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSaveTitle()}
                onKeyDown={(e) => e.key === 'Escape' && handleCancelEditTitle()}
                className="text-xl font-semibold text-secondary-900 bg-transparent focus:outline-none px-1"
                autoFocus
              />
              <span className="text-xs text-gray-500 mt-1">Hit Enter to save name</span>
            </div>
          ) : (
            <h1 
              className={`text-xl font-semibold text-secondary-900 ${userRole === 'owner' ? 'cursor-pointer hover:text-primary-600 transition-colors' : ''}`}
              onClick={handleStartEditingTitle}
              title={userRole === 'owner' ? 'Click to edit title' : ''}
            >
              {currentWhiteboard.title}
            </h1>
          )}
          <span className="px-2 py-1 bg-primary-100 text-primary-700 text-sm rounded-full">
            {userRole}
          </span>
          <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
            socketConnected 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }`}>
            <div className={`w-2 h-2 rounded-full ${
              socketConnected ? 'bg-green-500' : 'bg-red-500'
            }`}></div>
            <span>{socketConnected ? 'Connected' : 'Disconnected'}</span>
            {!socketConnected && (
              <button
                onClick={() => window.location.reload()}
                className="ml-2 text-xs underline hover:no-underline"
                title="Click to refresh and reconnect"
              >
                Refresh
              </button>
            )}
          </div>
        </div>
        
        <div className="flex items-center space-x-2 sm:space-x-3 flex-wrap gap-2">
          <AIAnalysisButton
            onClick={() => setShowAIAnalysis(true)}
            className="mr-2"
          />
          
          {/* Clear button - hidden for viewers */}
          {userRole !== 'viewer' && (
            <button
              onClick={handleClearCanvas}
              className="px-3 py-2 text-secondary-600 hover:text-secondary-900 hover:bg-secondary-100 rounded-md transition-colors"
            >
              Clear
            </button>
          )}
          
          <button
            onClick={handleShowSharePopup}
            className="px-3 py-2 text-secondary-600 hover:text-secondary-900 hover:bg-secondary-100 rounded-md transition-colors"
            title="Share"
          >
            <Info className="h-4 w-4" />
          </button>
          
          <button
            onClick={() => setShowParticipants(!showParticipants)}
            className="px-3 py-2 text-secondary-600 hover:text-secondary-900 hover:bg-secondary-100 rounded-md transition-colors flex items-center"
          >
            <Users className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Participants</span>
          </button>
          
          {/* End Session button for editors only */}
          {userRole === 'editor' && (
            <button
              onClick={handleShowEndSessionPopup}
              className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors flex items-center"
            >
              <LogOut className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">End Session</span>
            </button>
          )}
          
          {/* End Session button for viewers */}
          {userRole === 'viewer' && (
            <button
              onClick={handleShowEndSessionPopup}
              className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors flex items-center"
            >
              <LogOut className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">End Session</span>
            </button>
          )}
          
          {/* Owner-only buttons */}
          {userRole === 'owner' && (
            <button
              onClick={handleShowDeletePopup}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors flex items-center"
            >
              <X className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          )}
        </div>
      </div>

      {/* Drawing Toolbar - Visible for all but disabled for viewers */}
      <div className={`bg-white border-b border-secondary-200 px-6 py-3 flex items-center justify-between ${
        userRole === 'viewer' ? 'opacity-50 grayscale' : ''
      }`}>
        {/* Left side - Drawing Tools */}
        <div className="flex items-center space-x-2">
          {/* Tool Selection */}
          <div className="flex items-center space-x-1 bg-secondary-100 rounded-lg p-1">
          <button
            onClick={userRole === 'viewer' ? undefined : () => handleToolChange('pen')}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              selectedTool === 'pen' ? 'bg-white shadow-sm' : 'hover:bg-secondary-200'
            } ${userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''}`}
            title={userRole === 'viewer' ? 'View only mode' : 'Pen Tool'}
          >
            <PenTool className="h-4 w-4" />
          </button>
          <button
            onClick={userRole === 'viewer' ? undefined : () => handleToolChange('eraser')}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              selectedTool === 'eraser' ? 'bg-white shadow-sm' : 'hover:bg-secondary-200'
            } ${userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''}`}
            title={userRole === 'viewer' ? 'View only mode' : 'Eraser'}
          >
            <Eraser className="h-4 w-4" />
          </button>
          <button
            onClick={userRole === 'viewer' ? undefined : () => handleToolChange('select')}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              selectedTool === 'select' ? 'bg-white shadow-sm' : 'hover:bg-secondary-200'
            } ${userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''}`}
            title={userRole === 'viewer' ? 'View only mode' : 'Select Tool'}
          >
            <Move className="h-4 w-4" />
          </button>
          <button
            onClick={userRole === 'viewer' ? undefined : () => handleToolChange('text')}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              selectedTool === 'text' ? 'bg-white shadow-sm' : 'hover:bg-secondary-200'
            } ${userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''}`}
            title={userRole === 'viewer' ? 'View only mode' : 'Text Tool'}
          >
            <Type className="h-4 w-4" />
          </button>
          <button
            onClick={userRole === 'viewer' ? undefined : () => handleToolChange('rectangle')}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              selectedTool === 'rectangle' ? 'bg-white shadow-sm' : 'hover:bg-secondary-200'
            } ${userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''}`}
            title={userRole === 'viewer' ? 'View only mode' : 'Rectangle'}
          >
            <Square className="h-4 w-4" />
          </button>
          <button
            onClick={userRole === 'viewer' ? undefined : () => handleToolChange('circle')}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              selectedTool === 'circle' ? 'bg-white shadow-sm' : 'hover:bg-secondary-200'
            } ${userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''}`}
            title={userRole === 'viewer' ? 'View only mode' : 'Circle'}
          >
            <Circle className="h-4 w-4" />
          </button>
          <button
            onClick={userRole === 'viewer' ? undefined : () => handleToolChange('triangle')}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              selectedTool === 'triangle' ? 'bg-white shadow-sm' : 'hover:bg-secondary-200'
            } ${userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''}`}
            title={userRole === 'viewer' ? 'View only mode' : 'Triangle'}
          >
            <Triangle className="h-4 w-4" />
          </button>
          <button
            onClick={userRole === 'viewer' ? undefined : () => handleToolChange('line')}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              selectedTool === 'line' ? 'bg-white shadow-sm' : 'hover:bg-secondary-200'
            } ${userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''}`}
            title={userRole === 'viewer' ? 'View only mode' : 'Line'}
          >
            <Minus className="h-4 w-4" />
          </button>
          
          {/* Multimedia Tools */}
          <div className="border-l border-secondary-300 mx-2 h-6"></div>
          
          <button
            onClick={userRole === 'viewer' ? undefined : () => handleMediaUpload('image')}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              selectedTool === 'image' ? 'bg-white shadow-sm' : 'hover:bg-secondary-200'
            } ${userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''}`}
            title={userRole === 'viewer' ? 'View only mode' : 'Add Image'}
          >
            <Image className="h-4 w-4" />
          </button>
          
          <button
            onClick={userRole === 'viewer' ? undefined : () => handleMediaUpload('video')}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              selectedTool === 'video' ? 'bg-white shadow-sm' : 'hover:bg-secondary-200'
            } ${userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''}`}
            title={userRole === 'viewer' ? 'View only mode' : 'Add Video'}
          >
            <Video className="h-4 w-4" />
          </button>
        </div>

        {/* Color Palette */}
        <div className="flex items-center space-x-2">
          <span className="text-sm text-secondary-600">Color:</span>
          <div className="flex items-center space-x-1">
            {colors.map((color) => (
              <button
                key={color}
                onClick={userRole === 'viewer' ? undefined : () => handleColorChange(color)}
                disabled={userRole === 'viewer'}
                className={`w-6 h-6 rounded-full border-2 transition-all ${
                  selectedColor === color ? 'border-secondary-800 scale-110' : 'border-secondary-300 hover:scale-105'
                } ${userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''}`}
                style={{ backgroundColor: color }}
                title={userRole === 'viewer' ? 'View only mode' : color}
              />
            ))}
          </div>
        </div>

        {/* Brush Size */}
        <div className="flex items-center space-x-2">
          <span className="text-sm text-secondary-600">Size:</span>
          <select
            value={brushSize}
            onChange={userRole === 'viewer' ? undefined : (e) => handleBrushSizeChange(Number(e.target.value))}
            disabled={userRole === 'viewer'}
            className={`px-2 py-1 text-sm border border-secondary-300 rounded-md bg-white ${
              userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''
            }`}
          >
            {brushSizes.map((size) => (
              <option key={size} value={size}>
                {size}px
              </option>
            ))}
          </select>
        </div>

        {/* Font Settings (for text tool) */}
        {selectedTool === 'text' && (
          <>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-secondary-600">Font:</span>
              <select
                value={fontFamily}
                onChange={userRole === 'viewer' ? undefined : (e) => handleFontFamilyChange(e.target.value)}
                disabled={userRole === 'viewer'}
                className={`px-2 py-1 text-sm border border-secondary-300 rounded-md bg-white ${
                  userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''
                }`}
              >
                {fontFamilies.map((font) => (
                  <option key={font} value={font}>
                    {font}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-secondary-600">Size:</span>
              <select
                value={fontSize}
                onChange={userRole === 'viewer' ? undefined : (e) => handleFontSizeChange(Number(e.target.value))}
                disabled={userRole === 'viewer'}
                className={`px-2 py-1 text-sm border border-secondary-300 rounded-md bg-white ${
                  userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : ''
                }`}
              >
                {fontSizes.map((size) => (
                  <option key={size} value={size}>
                    {size}px
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      {/* Right side - Canvas Operations */}
      <div className="flex items-center space-x-2">
        {/* Cursor Tracking Toggle */}
        <button
          onClick={() => setIsTrackingCursor(!isTrackingCursor)}
          className={`p-2 rounded-md transition-colors relative ${
            isTrackingCursor 
              ? 'bg-blue-100 text-blue-700 border border-blue-300' 
              : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
          }`}
          title={isTrackingCursor ? 'Hide other cursors' : 'Show other cursors'}
        >
          <div className="w-4 h-4 relative">
            <div className={`w-3 h-3 rounded-full absolute top-0.5 left-0.5 ${
              isTrackingCursor ? 'bg-blue-600' : 'bg-current'
            }`}></div>
            <div className="w-1 h-1 bg-white rounded-full absolute top-1 left-1"></div>
          </div>
          
          {/* Active users count */}
          {isTrackingCursor && Object.keys(otherUserCursors).length > 0 && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
              {Object.keys(otherUserCursors).length}
            </div>
          )}
        </button>

        {/* Undo/Redo */}
        <div className="flex items-center space-x-1 bg-secondary-100 rounded-lg p-1">
          <button
            onClick={userRole === 'viewer' ? undefined : handleUndo}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : 'hover:bg-secondary-200'
            }`}
            title={userRole === 'viewer' ? 'View only mode' : 'Undo'}
          >
            <Undo className="h-4 w-4" />
          </button>
          <button
            onClick={userRole === 'viewer' ? undefined : handleRedo}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : 'hover:bg-secondary-200'
            }`}
            title={userRole === 'viewer' ? 'View only mode' : 'Redo'}
          >
            <Redo className="h-4 w-4" />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center space-x-1 bg-secondary-100 rounded-lg p-1">
          <button
            onClick={userRole === 'viewer' ? undefined : handleZoomOut}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : 'hover:bg-secondary-200'
            }`}
            title={userRole === 'viewer' ? 'View only mode' : 'Zoom Out'}
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            onClick={userRole === 'viewer' ? undefined : handleResetZoom}
            disabled={userRole === 'viewer'}
            className={`px-2 py-2 text-xs font-medium transition-colors ${
              userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : 'hover:bg-secondary-200'
            }`}
            title={userRole === 'viewer' ? 'View only mode' : 'Reset Zoom'}
          >
            100%
          </button>
          <button
            onClick={userRole === 'viewer' ? undefined : handleZoomIn}
            disabled={userRole === 'viewer'}
            className={`p-2 rounded-md transition-colors ${
              userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : 'hover:bg-secondary-200'
            }`}
            title={userRole === 'viewer' ? 'View only mode' : 'Zoom In'}
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>

        {/* Rotate */}
        <button
          onClick={userRole === 'viewer' ? undefined : handleRotate}
          disabled={userRole === 'viewer'}
          className={`p-2 rounded-md transition-colors ${
            userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : 'hover:bg-secondary-200'
          }`}
          title={userRole === 'viewer' ? 'View only mode' : 'Rotate Selected Object'}
        >
          <RotateCw className="h-4 w-4" />
        </button>

        {/* Download */}
        <button
          onClick={userRole === 'viewer' ? undefined : handleDownload}
          disabled={userRole === 'viewer'}
          className={`p-2 rounded-md transition-colors ${
            userRole === 'viewer' ? 'cursor-not-allowed opacity-50' : 'hover:bg-secondary-200'
          }`}
          title={userRole === 'viewer' ? 'View only mode' : 'Download as PNG'}
        >
          <Download className="h-4 w-4" />
        </button>
      </div>
    </div>

      {/* Canvas Container */}
      <div className="flex-1 relative overflow-hidden bg-white">
        {/* Viewer Mode Banner */}
        {userRole === 'viewer' && (
          <div className="absolute top-4 left-4 bg-blue-100 border border-blue-300 text-blue-800 px-4 py-2 rounded-md z-10">
            <div className="flex items-center space-x-2">
              <Eye className="h-4 w-4" />
              <span className="text-sm font-medium">View Only Mode</span>
              <button
                onClick={async () => {
                  const currentShareId = shareId || urlShareId;
                  if (canvas && currentShareId) {
                    try {
                      const response = await whiteboardAPI.getDrawingData(currentShareId);
                      if (response.success && response.data && response.data.drawingData) {
                        canvas.loadFromJSON(response.data.drawingData, () => {
                          ensureObjectControls(canvas);
                          recreateVideoElements(canvas);
                          canvas.renderAll();
                          toast.success('Canvas refreshed');
                        });
                      }
                    } catch (error) {
                      console.error('❌ Failed to refresh canvas:', error);
                      toast.error('Failed to refresh canvas');
                    }
                  }
                }}
                className="ml-2 text-xs underline hover:no-underline text-blue-600"
                title="Refresh canvas data"
              >
                Refresh
              </button>
            </div>
          </div>
        )}
        
        {/* Debug Info */}
        <div className="absolute top-4 right-4 bg-black bg-opacity-75 text-white text-xs p-2 rounded z-30">
          <div>Cursors: {Object.keys(otherUserCursors).length + (isTrackingCursor ? 1 : 0)}</div>
          <div>Tracking: {isTrackingCursor ? 'ON' : 'OFF'}</div>
          <div>Socket: {socketConnected ? 'Connected' : 'Disconnected'}</div>
        </div>
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
        
        {/* Other Users' Cursors */}
        {isTrackingCursor && Object.keys(otherUserCursors).map((userId, index) => {
          const cursor = otherUserCursors[userId];
          if (!cursor.position) return null;
          
          
          return (
            <div
              key={`cursor-${String(userId)}-${index}`}
              className="absolute pointer-events-none z-20 transition-all duration-100 ease-out"
              style={{
                left: `${cursor.position.x}px`,
                top: `${cursor.position.y}px`,
                transform: 'translate(-8px, -8px)'
              }}
            >
              {/* Cursor Icon */}
              <div className="relative">
                <div className={`w-4 h-4 rounded-full border-2 ${
                  cursor.isDrawing 
                    ? 'bg-red-500 border-red-600' 
                    : 'bg-blue-500 border-blue-600'
                } shadow-lg`}>
                  <div className="w-1 h-1 bg-white rounded-full absolute top-1 left-1"></div>
                </div>
                
                {/* Username Label */}
                <div className="absolute top-5 left-0 bg-gray-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap opacity-90 z-30">
                  {cursor.username}
                </div>
                
                {/* Drawing Indicator */}
                {cursor.isDrawing && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                )}
              </div>
            </div>
          );
        })}



        {/* Participants Panel */}
        {showParticipants && (
          <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg border border-secondary-200 p-4 w-64">
            <h3 className="font-semibold text-secondary-900 mb-3">
              Participants ({currentWhiteboard?.participants?.length || 0})
            </h3>
            <div className="space-y-2">
              {participantsLoading ? (
                <div className="text-sm text-secondary-500 italic">
                  Loading participants...
                </div>
              ) : currentWhiteboard?.participants?.length > 0 ? (
                currentWhiteboard.participants.map((participant, index) => (
                  <div key={`${String(participant.userId._id || participant.userId)}-${index}`} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${
                        (participant.userId._id || participant.userId) === user?._id ? 'bg-blue-500' : 'bg-green-500'
                      }`}></div>
                      <span className={`text-sm ${
                        (participant.userId._id || participant.userId) === user?._id ? 'text-blue-600 font-medium' : 'text-secondary-700'
                      }`}>
                        {participant.username}
                        {(participant.userId._id || participant.userId) === user?._id && ' (you)'}
                      </span>
                      <span className="text-xs text-secondary-500">
                        ({participant.role})
                      </span>
                    </div>
                    {/* Show toggle button only for owners and only for other participants who are not owners */}
                    {userRole === 'owner' && (participant.userId._id || participant.userId) !== user?._id && participant.role !== 'owner' && (
                      <button
                        onClick={() => handleToggleParticipantPermissions(String(participant.userId._id || participant.userId))}
                        className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                        title={`Make ${participant.username} ${participant.role === 'viewer' ? 'editor' : 'viewer'}`}
                      >
                        {participant.role === 'viewer' ? 'Make Editor' : 'Make Viewer'}
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-sm text-secondary-500 italic">
                  No active participants
                </div>
              )}
            </div>
          </div>
        )}

        {/* Share Popup */}
        {showSharePopup && (
          <div className="absolute bottom-4 right-4 bg-white rounded-lg shadow-lg border border-secondary-200 p-6 w-96">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-secondary-900">Your whiteboard's ready</h3>
              <button
                onClick={handleCloseSharePopup}
                className="text-secondary-400 hover:text-secondary-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <button 
              onClick={handleShowAddPeoplePopup}
              className="w-full bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 transition-colors flex items-center justify-center mb-4"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Add others
            </button>
            
            <p className="text-sm text-secondary-600 mb-3">
              Or share this whiteboard link with others you want to collaborate with
            </p>
            
            <div className="mb-3">
              <div className="flex items-center space-x-2 mb-2">
                <input
                  type="text"
                  value={`${window.location.origin}/join/${currentWhiteboard.shareId}`}
                  readOnly
                  className="flex-1 px-3 py-2 border border-secondary-300 rounded-md text-sm bg-secondary-50"
                />
                <button
                  onClick={handleCopyLink}
                  className="p-2 text-secondary-600 hover:text-secondary-900 hover:bg-secondary-100 rounded-md transition-colors"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 text-xs text-secondary-500">
              <div className="w-3 h-3 bg-secondary-400 rounded-full"></div>
              <span>People who use this link can join and collaborate</span>
            </div>
            
            <div className="mt-4 pt-3 border-t border-secondary-200 text-xs text-secondary-500">
              Joined as {user?.email}
            </div>
          </div>
        )}

        {/* Add People Popup */}
        {showAddPeoplePopup && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg border border-secondary-200 p-6 w-96">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-secondary-900">Add people</h3>
                <button
                  onClick={handleCloseAddPeoplePopup}
                  className="text-secondary-400 hover:text-secondary-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              <button 
                onClick={handleInviteUser}
                className="w-full bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 transition-colors flex items-center justify-center mb-4"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Invite
              </button>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Enter name or email
                </label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="w-full px-3 py-2 border border-secondary-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  onKeyPress={(e) => e.key === 'Enter' && handleInviteUser()}
                />
              </div>
              
              <div className="border-t border-secondary-200 pt-4">
                <h4 className="text-sm font-medium text-secondary-900 mb-3">Suggestions</h4>
                <div className="space-y-2">
                  <div className="flex items-center space-x-3 p-2 hover:bg-secondary-50 rounded-md cursor-pointer">
                    <div className="w-8 h-8 bg-secondary-300 rounded-full flex items-center justify-center text-sm font-medium text-secondary-700">
                      DM
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-secondary-900">Divyanshu Mamgain</div>
                      <div className="text-xs text-secondary-500">divyanshu@theexpertcommunity.com</div>
                    </div>
                    <input type="checkbox" className="rounded border-secondary-300" />
                  </div>
                  
                  <div className="flex items-center space-x-3 p-2 hover:bg-secondary-50 rounded-md cursor-pointer">
                    <div className="w-8 h-8 bg-secondary-300 rounded-full flex items-center justify-center text-sm font-medium text-secondary-700">
                      V
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-secondary-900">Vinit</div>
                      <div className="text-xs text-secondary-500">vinit@theexpertcommunity.com</div>
                    </div>
                    <input type="checkbox" className="rounded border-secondary-300" />
                  </div>
                  
                  <div className="flex items-center space-x-3 p-2 hover:bg-secondary-50 rounded-md cursor-pointer">
                    <div className="w-8 h-8 bg-secondary-300 rounded-full flex items-center justify-center text-sm font-medium text-secondary-700">
                      SS
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-secondary-900">Shorya Sethia</div>
                      <div className="text-xs text-secondary-500">shoryasethia4may@gmail.com</div>
                    </div>
                    <input type="checkbox" className="rounded border-secondary-300" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}



        {/* Delete Confirmation Popup */}
        {showDeletePopup && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg border border-secondary-200 p-6 w-96">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-secondary-900">Delete Whiteboard</h3>
                <button
                  onClick={handleCloseDeletePopup}
                  className="text-secondary-400 hover:text-secondary-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              <div className="mb-6">
                <p className="text-secondary-700">
                  Are you sure you want to delete this whiteboard? This action cannot be undone.
                </p>
              </div>
              
              <div className="flex items-center justify-end space-x-3">
                <button
                  onClick={handleCloseDeletePopup}
                  className="px-4 py-2 text-secondary-600 hover:text-secondary-900 hover:bg-secondary-100 rounded-md transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEndWhiteboard}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* End Session Confirmation Popup */}
        {showEndSessionPopup && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg border border-secondary-200 p-6 w-96">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-secondary-900">End Session</h3>
                <button
                  onClick={handleCloseEndSessionPopup}
                  className="text-secondary-400 hover:text-secondary-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              <div className="mb-6">
                <p className="text-secondary-700">
                  Are you sure you want to end your session? You will be removed from this whiteboard and redirected to the dashboard.
                </p>
              </div>
              
              <div className="flex items-center justify-end space-x-3">
                <button
                  onClick={handleCloseEndSessionPopup}
                  className="px-4 py-2 text-secondary-600 hover:text-secondary-900 hover:bg-secondary-100 rounded-md transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEndSession}
                  className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors"
                >
                  End Session
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Join Request Notification Popup */}
        {showJoinRequestPopup && joinRequests.length > 0 && (
          <div className="absolute bottom-4 right-4 bg-gray-800 rounded-lg shadow-lg border border-gray-700 p-4 w-80">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-white">Someone wants to join</h3>
              <button
                onClick={() => setShowJoinRequestPopup(false)}
                className="text-gray-400 hover:text-gray-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            
            {joinRequests.map((request, index) => (
              <div key={`${String(request.userId)}-${index}`} className="mb-3 last:mb-0">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center text-sm font-medium text-white">
                    {request.username?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="flex-1">
                    <div className="text-white font-medium">{request.username}</div>
                    <div className="text-gray-400 text-sm">{request.email}</div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleAcceptJoinRequest(request)}
                    className="flex-1 bg-green-600 text-white py-2 px-3 rounded-md hover:bg-green-700 transition-colors text-sm"
                  >
                    Admit
                  </button>
                  <button
                    onClick={() => handleDenyJoinRequest(request)}
                    className="flex-1 bg-gray-600 text-white py-2 px-3 rounded-md hover:bg-gray-700 transition-colors text-sm"
                  >
                    Deny
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Hidden File Input for Media Upload */}
        <input
          ref={fileInputRef}
          type="file"
          accept={mediaType === 'image' ? 'image/*' : 'video/*'}
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />

        {/* Media Upload Popup */}
        {showMediaUpload && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg border border-secondary-200 p-6 w-96">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-secondary-900">
                  Add {mediaType === 'image' ? 'Image' : 'Video'}
                </h3>
                <button
                  onClick={handleCloseMediaUpload}
                  className="text-secondary-400 hover:text-secondary-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              {/* Upload Mode Tabs */}
              <div className="flex mb-4 border-b border-secondary-200">
                <button
                  onClick={() => setMediaUploadMode('file')}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                    mediaUploadMode === 'file'
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-secondary-600 hover:text-secondary-900'
                  }`}
                >
                  Upload File
                </button>
                <button
                  onClick={() => setMediaUploadMode('url')}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                    mediaUploadMode === 'url'
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-secondary-600 hover:text-secondary-900'
                  }`}
                >
                  From URL
                </button>
              </div>
              
              {mediaUploadMode === 'file' ? (
                <div className="mb-6">
                  <p className="text-secondary-700 mb-4">
                    {mediaType === 'image' 
                      ? 'Select an image to add to the whiteboard. The image will be automatically scaled to fit.'
                      : 'Select a video to add to the whiteboard. The video will be added with controls.'
                    }
                  </p>
                  
                  <div 
                    className="flex items-center justify-center p-8 border-2 border-dashed border-secondary-300 rounded-lg cursor-pointer hover:border-primary-400 hover:bg-primary-50 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <div className="text-center">
                      {mediaType === 'image' ? (
                        <FileImage className="h-12 w-12 text-secondary-400 mx-auto mb-2" />
                      ) : (
                        <FileVideo className="h-12 w-12 text-secondary-400 mx-auto mb-2" />
                      )}
                      <p className="text-secondary-600">
                        Click to select {mediaType === 'image' ? 'an image' : 'a video'} file
                      </p>
                      <p className="text-xs text-secondary-500 mt-1">
                        {mediaType === 'image' ? 'Supports: JPG, PNG, GIF, WebP' : 'Supports: MP4, WebM, OGV'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mb-6">
                  <p className="text-secondary-700 mb-4">
                    {mediaType === 'image' 
                      ? 'Enter the URL of an image to add to the whiteboard.'
                      : 'Enter the URL of a video to add to the whiteboard.'
                    }
                  </p>
                  
                  <div className="space-y-3">
                    <input
                      type="url"
                      value={mediaURL}
                      onChange={(e) => setMediaURL(e.target.value)}
                      placeholder={`Enter ${mediaType} URL...`}
                      className="w-full px-3 py-2 border border-secondary-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                    <p className="text-xs text-secondary-500">
                      {mediaType === 'image' 
                        ? 'Supports: JPG, PNG, GIF, WebP URLs'
                        : 'For videos, a placeholder will be created with the URL'
                      }
                    </p>
                  </div>
                </div>
              )}
              
              <div className="flex items-center justify-center space-x-3">
                <button
                  onClick={handleCloseMediaUpload}
                  className="px-4 py-2 text-secondary-600 hover:text-secondary-900 hover:bg-secondary-100 rounded-md transition-colors"
                >
                  Cancel
                </button>
                {mediaUploadMode === 'url' && (
                  <button
                    onClick={() => {
                      if (mediaURL.trim()) {
                        handleAddMediaFromURL(mediaURL.trim(), mediaType);
                        setMediaURL('');
                        setShowMediaUpload(false);
                      } else {
                        toast.error('Please enter a valid URL');
                      }
                    }}
                    className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors"
                  >
                    Add {mediaType === 'image' ? 'Image' : 'Video'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* AI Analysis Panel */}
      <AIAnalysisPanel
        shareId={shareId || urlShareId || currentWhiteboard?.shareId}
        isOpen={showAIAnalysis}
        onClose={() => setShowAIAnalysis(false)}
      />
    </div>
  );
};

export default Whiteboard; 