import React from 'react';
import { Brain } from 'lucide-react';

const AIAnalysisButton = ({ onClick, className = "" }) => {
  return (
    <button
      onClick={onClick}
      className={`bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all duration-200 flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:scale-105 ${className}`}
      title="Analyze whiteboard with AI"
    >
      <Brain size={18} />
      <span className="font-medium hidden sm:inline">AI Analysis</span>
    </button>
  );
};

export default AIAnalysisButton;
