import React from 'react'

const Logo = ({ className = "", showText = true }) => {
  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {/* SVG Logo */}
      <svg 
        className="h-8 w-8 text-primary-600 flex-shrink-0" 
        viewBox="0 0 24 24" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Whiteboard background */}
        <rect x="2" y="3" width="20" height="18" rx="2" fill="white" stroke="currentColor" strokeWidth="2"/>
        
        {/* Grid lines */}
        <line x1="6" y1="7" x2="18" y2="7" stroke="currentColor" strokeWidth="1" opacity="0.3"/>
        <line x1="6" y1="11" x2="18" y2="11" stroke="currentColor" strokeWidth="1" opacity="0.3"/>
        <line x1="6" y1="15" x2="18" y2="15" stroke="currentColor" strokeWidth="1" opacity="0.3"/>
        
        {/* Vertical lines */}
        <line x1="10" y1="7" x2="10" y2="15" stroke="currentColor" strokeWidth="1" opacity="0.3"/>
        <line x1="14" y1="7" x2="14" y2="15" stroke="currentColor" strokeWidth="1" opacity="0.3"/>
        
        {/* Drawing elements */}
        <circle cx="8" cy="9" r="1" fill="currentColor" opacity="0.7"/>
        <path d="M12 9 L14 11 L12 13" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.8"/>
        <rect x="15" y="8" width="2" height="2" fill="currentColor" opacity="0.6"/>
      </svg>
      
      {/* Text Logo */}
      {showText && (
        <span className="text-xl font-bold text-secondary-900">
          WhiteBoard
        </span>
      )}
    </div>
  )
}

export default Logo 