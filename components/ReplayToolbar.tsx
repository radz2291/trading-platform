
import React from 'react';
import { useReplay } from '../context/ReplayContext';
import { ReplayTimingMenu } from './ReplayTimingMenu';

export const ReplayToolbar: React.FC = () => {
    const { state, play, pause, step, toggleReplay, jumpToRandomTime, setSpeed, setSkipGaps } = useReplay();

    if (!state.isReplayMode) {
        return null;
    }

    return (
        <div className="flex items-center gap-3 p-1.5 mica rounded-xl border border-white/10 shadow-2xl min-w-max">
            {/* Playback Controls */}
            <div className="flex items-center gap-1 bg-black/20 rounded-lg p-1 border border-white/5">
                <div className="px-2 flex flex-col items-start justify-center sr-only">
                    <span className="text-[9px] font-bold text-white/30 uppercase tracking-wider leading-none">Playback</span>
                </div>

                <button
                    onClick={() => step(-1)}
                    className="p-1.5 text-white/40 hover:text-white hover:bg-white/10 rounded transition-all"
                    title="Step Backward"
                >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>

                <button
                    onClick={state.isPlaying ? pause : play}
                    className={`p-1.5 rounded transition-all ${state.isPlaying ? 'bg-[#C1B4FF] text-black shadow-lg shadow-[#C1B4FF]/20' : 'bg-white/10 text-white hover:bg-white/20'}`}
                >
                    {state.isPlaying ? (
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                        </svg>
                    ) : (
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    )}
                </button>

                <button
                    onClick={() => step(1)}
                    className="p-1.5 text-white/40 hover:text-white hover:bg-white/10 rounded transition-all"
                    title="Step Forward"
                >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            </div>

            <div className="h-6 w-[1px] bg-white/5" />

            {/* Speed Control */}
            <div className="flex items-center bg-black/20 rounded-lg p-1 border border-white/5">
                {[1, 5, 10, 100].map(s => (
                    <button
                        key={s}
                        onClick={() => setSpeed(s)}
                        className={`px-2 py-1 text-[9px] font-bold rounded transition-all ${state.speed === s ? 'bg-white/10 text-white' : 'text-white/30 hover:text-white/60'}`}
                    >
                        {s}x
                    </button>
                ))}
            </div>

            {/* Info and Tools */}
            <div className="flex items-center gap-1.5">
                <div className="flex flex-col px-2">
                    <span className="text-[9px] font-bold text-white/30 uppercase tracking-wider leading-none mb-0.5">Time</span>
                    <span className="text-[10px] font-mono text-white/90 leading-none">
                        {new Date(state.currentTime * 1000).toISOString().replace('T', ' ').substring(0, 16)}
                    </span>
                </div>

                <div className="h-6 w-[1px] bg-white/5 mx-1" />

                <button
                    onClick={() => setSkipGaps(!state.skipGaps)}
                    className={`px-2 py-1 text-[9px] font-bold rounded border transition-all uppercase tracking-tight ${state.skipGaps ? 'bg-[#C1B4FF]/10 text-[#C1B4FF] border-[#C1B4FF]/30' : 'text-white/40 border-white/10 hover:text-white/60 hover:border-white/20'}`}
                >
                    Skip Gaps
                </button>

                <ReplayTimingMenu />

                <button
                    onClick={() => toggleReplay()}
                    className="ml-1 p-1.5 text-white/20 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                    title="Exit Replay"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>
        </div>
    );
};
