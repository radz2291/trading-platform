
import React from 'react';
import { useReplay } from '../context/ReplayContext';

export const ReplayToolbar: React.FC = () => {
    const { state, play, pause, step, toggleReplay, jumpToRandomTime, setSpeed, setSkipGaps } = useReplay();

    if (!state.isReplayMode) {
        return (
            <div className="flex items-center gap-2 p-2 bg-black/40 backdrop-blur-md border-b border-white/10">
                <button
                    onClick={() => toggleReplay()}
                    className="px-3 py-1 text-xs font-bold text-white/70 hover:text-white bg-white/5 hover:bg-white/10 rounded border border-white/10 transition-all"
                >
                    ENTER REPLAY
                </button>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-between gap-4 p-2 bg-blue-600/20 backdrop-blur-md border-b border-blue-500/30">
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-blue-400 px-2 tracking-widest uppercase">Replay Mode</span>
                <div className="h-4 w-[1px] bg-white/10 mr-2" />

                <button
                    onClick={() => step(-1)}
                    className="p-1.5 text-white/70 hover:text-white bg-white/5 hover:bg-white/10 rounded transition-all"
                    title="Step Backward"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>

                <button
                    onClick={state.isPlaying ? pause : play}
                    className={`p-1.5 rounded transition-all ${state.isPlaying ? 'bg-orange-500/20 text-orange-400' : 'bg-green-500/20 text-green-400'}`}
                >
                    {state.isPlaying ? (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                        </svg>
                    ) : (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    )}
                </button>

                <button
                    onClick={() => step(1)}
                    className="p-1.5 text-white/70 hover:text-white bg-white/5 hover:bg-white/10 rounded transition-all"
                    title="Step Forward"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            </div>

            <div className="flex items-center gap-3">
                <div className="flex items-center bg-black/30 rounded p-0.5 border border-white/5">
                    {[1, 5, 10, 100, 1000].map(s => (
                        <button
                            key={s}
                            onClick={() => setSpeed(s)}
                            className={`px-2 py-0.5 text-[9px] font-bold rounded transition-all ${state.speed === s ? 'bg-blue-500 text-white shadow-lg' : 'text-white/40 hover:text-white/80'}`}
                        >
                            {s}x
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-1 bg-black/20 rounded px-2 py-1">
                    <span className="text-[10px] text-white/40 uppercase">Time</span>
                    <span className="text-xs font-mono text-white/90">
                        {new Date(state.currentTime * 1000).toISOString().replace('T', ' ').substring(0, 19)}
                    </span>
                </div>

                <button
                    onClick={() => setSkipGaps(!state.skipGaps)}
                    className={`px-2 py-1 text-[10px] font-bold rounded border transition-all uppercase tracking-tight ${state.skipGaps ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' : 'text-white/40 border-white/10 hover:text-white/60'}`}
                    title={state.skipGaps ? "Gap skipping is ON" : "Gap skipping is OFF"}
                >
                    Skip Gaps
                </button>

                <button
                    onClick={jumpToRandomTime}
                    className="px-3 py-1 text-[10px] font-bold text-white/70 hover:text-white bg-white/5 hover:bg-white/10 rounded border border-white/10 transition-all uppercase tracking-tight"
                >
                    Random Jump
                </button>

                <button
                    onClick={() => toggleReplay()}
                    className="px-3 py-1 text-[10px] font-bold text-red-400 hover:text-red-300 bg-red-400/10 hover:bg-red-400/20 rounded border border-red-400/30 transition-all uppercase"
                >
                    Exit
                </button>
            </div>
        </div>
    );
};
