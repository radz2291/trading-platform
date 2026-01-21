
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DrawingTool } from '../types';

interface DrawingToolbarProps {
  activeTool: DrawingTool;
  onSelectTool: (tool: DrawingTool) => void;
}

const DrawingToolbar: React.FC<DrawingToolbarProps> = ({ activeTool, onSelectTool }) => {
  const tools: { id: DrawingTool; icon: React.ReactNode; label: string }[] = [
    {
      id: 'cursor',
      label: 'Cross',
      icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
    },
    {
      id: 'trendline',
      label: 'Trend',
      icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 19L19 5m0 0h-4m4 0v4" />
    },
    {
      id: 'rectangle',
      label: 'Shape',
      icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5z" />
    },
    {
      id: 'ruler',
      label: 'Measure',
      icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 6l3 12h12l3-12H3z M9 18v-4m6 4v-4" />
    },
    {
      id: 'eraser',
      label: 'Clear',
      icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    }
  ];

  return (
    <div className="flex flex-col items-center pb-2 px-1 mica border border-white/10 rounded-xl shadow-2xl group/toolbar">
      {/* Handle/Grip - Functional or Visual? Visual now since ChartWidget handles drag */}
      <div className="w-full h-8 flex flex-col gap-1 items-center justify-center hover:bg-white/5 rounded-t-xl transition-colors mb-1 cursor-move">
        <div className="grid grid-cols-2 gap-1.5 opacity-20 group-hover/toolbar:opacity-60 transition-opacity">
          {[...Array(4)].map((_, i) => <div key={i} className="w-1 h-1 bg-white rounded-full" />)}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        {tools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => onSelectTool(tool.id)}
            className={`p-3 rounded-lg transition-all relative group flex items-center justify-center
              ${activeTool === tool.id
                ? 'bg-[#C1B4FF] text-black shadow-lg'
                : 'text-white/40 hover:text-white hover:bg-white/5'
              }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {tool.icon}
            </svg>
            <div className="absolute left-14 px-2 py-1 mica border border-white/10 rounded text-[10px] font-bold text-[#C1B4FF] opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
              {tool.label}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default DrawingToolbar;
