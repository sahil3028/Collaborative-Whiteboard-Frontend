const API_BASE_URL = '/api/multimedia';

class MultimediaAPI {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  // Get auth headers with cookies
  getAuthHeaders() {
    return {
      'Content-Type': 'application/json'
    };
  }

  // Upload file
  async uploadFile(file, shareId, whiteboardId) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('shareId', shareId);
      formData.append('whiteboardId', whiteboardId);

      const response = await fetch(`${this.baseURL}/upload`, {
        method: 'POST',
        credentials: 'include', // Include cookies
        body: formData
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Upload failed');
      }

      return data;
    } catch (error) {
      console.error('Upload error:', error);
      throw error;
    }
  }

  // Upload from URL
  async uploadFromUrl(url, fileType, shareId, whiteboardId) {
    try {
      const response = await fetch(`${this.baseURL}/upload-url`, {
        method: 'POST',
        credentials: 'include', // Include cookies
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          url,
          fileType,
          shareId,
          whiteboardId
        })
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'URL upload failed');
      }

      return data;
    } catch (error) {
      console.error('URL upload error:', error);
      throw error;
    }
  }

  // Get files by whiteboard
  async getFilesByWhiteboard(shareId, options = {}) {
    try {
      const { page = 1, limit = 20, fileType } = options;
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString()
      });

      if (fileType) {
        params.append('fileType', fileType);
      }

      const response = await fetch(`${this.baseURL}/whiteboard/${shareId}?${params}`, {
        method: 'GET',
        credentials: 'include', // Include cookies
        headers: this.getAuthHeaders()
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to get files');
      }

      return data;
    } catch (error) {
      console.error('Get files error:', error);
      throw error;
    }
  }

  // Get file by ID
  async getFileById(id) {
    try {
      const response = await fetch(`${this.baseURL}/file/${id}`, {
        method: 'GET',
        credentials: 'include', // Include cookies
        headers: this.getAuthHeaders()
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to get file');
      }

      return data;
    } catch (error) {
      console.error('Get file error:', error);
      throw error;
    }
  }

  // Delete file
  async deleteFile(id) {
    try {
      const response = await fetch(`${this.baseURL}/file/${id}`, {
        method: 'DELETE',
        credentials: 'include', // Include cookies
        headers: this.getAuthHeaders()
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete file');
      }

      return data;
    } catch (error) {
      console.error('Delete file error:', error);
      throw error;
    }
  }

  // Get storage statistics
  async getStorageStats(userId = null) {
    try {
      const params = userId ? `?userId=${userId}` : '';
      const response = await fetch(`${this.baseURL}/stats${params}`, {
        method: 'GET',
        credentials: 'include', // Include cookies
        headers: this.getAuthHeaders()
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to get storage stats');
      }

      return data;
    } catch (error) {
      console.error('Get storage stats error:', error);
      throw error;
    }
  }

  // Get file URL
  getFileUrl(filename) {
    return `${this.baseURL}/files/${filename}`;
  }

  // Get file URL with uploads path (alternative)
  getFileUrlWithUploads(filename) {
    return `${this.baseURL}/uploads/${filename}`;
  }

  // Get thumbnail URL
  getThumbnailUrl(filename) {
    return `${this.baseURL}/thumbnails/${filename}`;
  }

  // Validate file before upload
  validateFile(file) {
    const maxSize = 100 * 1024 * 1024; // 100MB
    const supportedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'image/tiff',
      'video/mp4', 'video/webm', 'video/ogg', 'video/avi', 'video/mov', 'video/wmv',
      'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/aac', 'audio/flac'
    ];

    const errors = [];

    if (file.size > maxSize) {
      errors.push(`File size exceeds maximum limit of 100MB`);
    }

    if (!supportedTypes.includes(file.type)) {
      errors.push('Unsupported file type. Please upload an image, video, or audio file.');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Format file size
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Get file type from MIME type
  getFileType(mimeType) {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    return 'unknown';
  }

  // Create file preview URL
  createPreviewUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(file);
    });
  }
}

export default new MultimediaAPI(); 