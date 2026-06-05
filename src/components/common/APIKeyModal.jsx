import React, { useState } from 'react';
import { Key, AlertCircle } from 'lucide-react';

const APIKeyModal = ({ isOpen, onClose, onSave }) => {
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState('');

  const handleSave = () => {
    if (!apiKey.trim()) {
      setError('Please enter a valid API key');
      return;
    }
    
    if (!apiKey.startsWith('AIzaSy')) {
      setError('Please enter a valid Google Gemini API key');
      return;
    }

    // Save to localStorage
    localStorage.setItem('gemini_api_key', apiKey.trim());
    onSave(apiKey.trim());
    setApiKey('');
    setError('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <div className="flex items-center space-x-3 mb-4">
          <Key className="text-blue-600" size={24} />
          <h2 className="text-xl font-semibold">Google Gemini API Key Required</h2>
        </div>
        
        <p className="text-gray-600 mb-4">
          To use AI analysis features, please provide your Google Gemini API key. 
          This will be stored locally in your browser.
        </p>
        
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            API Key
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => {
              setApiKey(e.target.value);
              setError('');
            }}
            placeholder="AIzaSy..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {error && (
            <div className="flex items-center space-x-2 mt-2 text-red-600">
              <AlertCircle size={16} />
              <span className="text-sm">{error}</span>
            </div>
          )}
        </div>
        
        <div className="text-sm text-gray-500 mb-6">
          <p>You can get your API key from:</p>
          <a 
            href="https://makersuite.google.com/app/apikey" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            Google AI Studio → API Keys
          </a>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Save API Key
          </button>
        </div>
      </div>
    </div>
  );
};

export default APIKeyModal;
