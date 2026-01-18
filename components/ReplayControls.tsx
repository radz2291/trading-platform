
import React from 'react';

interface ReplayControlsProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  onStep: () => void;
  onStop: () => void;
}

const ReplayControls: React.FC<ReplayControlsProps> = ({ isPlaying, onPlayPause, onStep, onStop }) => {
  return (
    <div className="mica rounded-xl px-4 py-2.5 flex items-center gap-4 shadow-2xl border border-white/10 max-w-full">
      <div className="flex items-center gap-2 pr-3 border-r border-white/10 shrink-0">
        <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
        <span className="text-[12px] font-bold text-[#C1B4FF] uppercase tracking-wider">Replay</span>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <button onClick={onStop} className="text-white/40 hover:text-red-400 transition-colors p-1" title="Exit Replay">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
        <button onClick={onPlayPause} className="text-white/60 hover:text-[#C1B4FF] transition-colors p-1" title={isPlaying ? "Pause" : "Play"}>
          {isPlaying ? (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
          ) : (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7L8 5z" /></svg>
          )}
        </button>
        <button onClick={onStep} className="text-white/60 hover:text-[#C1B4FF] transition-colors p-1" title="Step Forward">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
        </button>
      </div>

      <div className="flex items-center gap-2 pl-3 border-l border-white/10 shrink-0">
        <span className="text-[12px] font-bold text-white/40 font-mono">1x</span>
      </div>
    </div>
  );
};

export default ReplayControls;
