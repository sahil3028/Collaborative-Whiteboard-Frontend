import React, { useState } from 'react';
import { Brain, Download, Loader, FileText, User } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { whiteboardAPI } from '../../services/whiteboardAPI';
import APIKeyModal from '../common/APIKeyModal';

const AIAnalysisPanel = ({ shareId, isOpen, onClose }) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [showAPIKeyModal, setShowAPIKeyModal] = useState(false);
  const [userApiKey, setUserApiKey] = useState(localStorage.getItem('gemini_api_key') || '');

  const handleAnalyze = async () => {
    // Check if API key is available
    if (!userApiKey) {
      setShowAPIKeyModal(true);
      return;
    }

    setIsAnalyzing(true);
    try {
      // Capture whiteboard image
      const canvas = document.querySelector('canvas');
      let whiteboardImage = null;
      
      if (canvas) {
        whiteboardImage = canvas.toDataURL('image/png');
      }

      const result = await whiteboardAPI.analyzeWhiteboard(shareId, userApiKey, whiteboardImage);
      setAnalysisResult(result.data);
      toast.success('AI analysis completed!');
    } catch (error) {
      console.error('Analysis error:', error);
      if (error.response?.status === 401) {
        toast.error('Invalid API key. Please check your API key.');
        setShowAPIKeyModal(true);
      } else {
        toast.error('Failed to analyze whiteboard');
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!userApiKey) {
      setShowAPIKeyModal(true);
      return;
    }

    setIsGeneratingPDF(true);
    try {
      // Capture whiteboard image for PDF
      const canvas = document.querySelector('canvas');
      let whiteboardImage = null;
      
      if (canvas) {
        whiteboardImage = canvas.toDataURL('image/png');
      }

      const response = await whiteboardAPI.generateSummaryPDF(shareId, userApiKey, whiteboardImage);
      
      // Create blob URL and download
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `whiteboard-summary-${shareId}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('PDF downloaded successfully!');
    } catch (error) {
      console.error('PDF generation error:', error);
      if (error.response?.status === 401) {
        toast.error('Invalid API key. Please check your API key.');
        setShowAPIKeyModal(true);
      } else {
        toast.error('Failed to generate PDF');
      }
    } finally {
      setIsGeneratingPDF(false);
    }
  };



  const formatSectionContent = (content) => {
    if (!content) return '';
    
    // Simple formatting for display
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br/>');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Brain size={28} />
              <div>
                <h2 className="text-2xl font-bold">AI Whiteboard Analysis</h2>
                <p className="text-purple-100">Powered by Google Gemini</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-3 transition-colors text-2xl font-bold w-10 h-10 flex items-center justify-center"
            >
              ×
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {!analysisResult && (
            <div className="text-center py-12">
              <Brain size={64} className="mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                Ready to Analyze Your Whiteboard
              </h3>
              <p className="text-gray-500 mb-6">
                Our AI will analyze your whiteboard content and provide detailed insights,
                summaries, and recommendations.
              </p>
              
              <div className="flex justify-center">
                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2 disabled:opacity-50"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader className="animate-spin" size={20} />
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <Brain size={20} />
                      <span>Start AI Analysis</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Analysis Results */}
          {analysisResult && (
            <div className="space-y-6">
              {/* Action Buttons */}
              <div className="flex justify-between items-center bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="font-medium">Analysis Complete</span>
                  <span className="text-sm text-gray-500">
                    {new Date(analysisResult.metadata.analyzedAt).toLocaleString()}
                  </span>
                </div>
                
                <div className="flex space-x-3">
                  <button
                    onClick={handleDownloadPDF}
                    disabled={isGeneratingPDF}
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-2 disabled:opacity-50"
                  >
                    {isGeneratingPDF ? (
                      <>
                        <Loader className="animate-spin" size={16} />
                        <span>Generating PDF...</span>
                      </>
                    ) : (
                      <>
                        <Download size={16} />
                        <span>Download PDF</span>
                      </>
                    )}
                  </button>
                  
                  <button
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                    className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors flex items-center space-x-2 disabled:opacity-50"
                  >
                    <Brain size={16} />
                    <span>Re-analyze</span>
                  </button>
                </div>
              </div>

              {/* Analysis Sections */}
              {analysisResult.insights.sections && Object.entries(analysisResult.insights.sections).map(([sectionKey, content]) => {
                // Use better section titles
                const sectionTitles = {
                  'what_i_see': 'Visual Content',
                  'main_content': 'Main Content',
                  'overall_purpose': 'Purpose',
                  'key_insights': 'Key Insights',
                  'visual_content': 'Visual Content',
                  'purpose': 'Purpose'
                };
                
                const title = sectionTitles[sectionKey] || sectionKey.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                
                return (
                  <div key={sectionKey} className="bg-gray-50 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-3">
                      {title}
                    </h3>
                    <div 
                      className="text-gray-700 leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: formatSectionContent(content) }}
                    />
                  </div>
                );
              })}
              
              {/* Full Summary Fallback */}
              {!analysisResult.insights.sections && analysisResult.insights.fullSummary && (
                <div className="bg-gray-50 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-3">AI Analysis Summary</h3>
                  <div 
                    className="text-gray-700 leading-relaxed whitespace-pre-wrap"
                  >
                    {analysisResult.insights.fullSummary}
                  </div>
                </div>
              )}
            </div>
          )}


        </div>

        {/* API Key Modal */}
        <APIKeyModal
          isOpen={showAPIKeyModal}
          onClose={() => setShowAPIKeyModal(false)}
          onSave={(apiKey) => setUserApiKey(apiKey)}
        />
      </div>
    </div>
  );
};

export default AIAnalysisPanel;
