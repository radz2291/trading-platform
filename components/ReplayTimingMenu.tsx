
import React, { useState, useRef, useEffect } from 'react';
import { useReplay } from '../context/ReplayContext';

export const ReplayTimingMenu: React.FC = () => {
    const {
        state,
        seek,
        jumpToFirstAvailable,
        jumpToRandomTime,
        setIsSelectBarMode
    } = useReplay();
    const [isOpen, setIsOpen] = useState(false);
    const [tempDate, setTempDate] = useState<string>('');
    const menuRef = useRef<HTMLDivElement>(null);
    const dateInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelectBar = () => {
        setIsSelectBarMode(true);
        setIsOpen(false);
    };

    const handleFirstAvailable = () => {
        jumpToFirstAvailable();
        setIsOpen(false);
    };

    const handleRandom = () => {
        jumpToRandomTime();
        setIsOpen(false);
    };

    const handleSelectDateClick = () => {
        if (dateInputRef.current) {
            try {
                // Modern browsers requirement for user gesture
                dateInputRef.current.showPicker();
            } catch (e) {
                // Fallback for older browsers
                dateInputRef.current.click();
            }
        }
    };

    const handleButtonClick = () => {
        if (state.isSelectBarMode) {
            setIsSelectBarMode(false);
        } else {
            setIsOpen(!isOpen);
            if (!isOpen) setTempDate(''); // Reset temp date when opening
        }
    };

    const handleConfirmJump = () => {
        if (!tempDate) return;
        const time = new Date(tempDate).getTime() / 1000;
        seek(time, state.currentTimeframe);
        setIsOpen(false);
        setTempDate('');
    };

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={handleButtonClick}
                className={`flex items-center gap-2 px-3 py-1 text-[10px] font-bold rounded border transition-all uppercase tracking-tight ${isOpen || state.isSelectBarMode ? 'bg-[#C1B4FF] text-black border-[#C1B4FF]' : 'text-white/70 hover:text-white bg-white/5 border-white/10 hover:bg-white/10'}`}
            >
                <div className="flex items-center gap-1.5 font-sans">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    <span>{state.isSelectBarMode ? 'Select Bar...' : 'Random bar'}</span>
                    <svg className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </button>

            {isOpen && (
                <div className="absolute bottom-full mb-2 left-0 w-52 mica border border-white/10 rounded-lg shadow-2xl py-1.5 z-[200]">
                    <div className="px-3 py-1 mb-1 border-b border-white/5">
                        <span className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Replay Timing</span>
                    </div>

                    <button
                        onClick={handleSelectBar}
                        className="w-full px-3 py-2 flex items-center gap-3 text-left hover:bg-white/5 text-white/70 hover:text-white transition-colors group"
                    >
                        <svg className="w-4 h-4 text-white/20 group-hover:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        <span className="text-[11px] font-medium">Select bar</span>
                    </button>

                    <div className="px-2 pb-2 space-y-1">
                        <div className="relative">
                            <button
                                onClick={handleSelectDateClick}
                                className={`w-full px-3 py-2 flex items-center justify-between text-left rounded hover:bg-white/5 transition-colors group ${tempDate ? 'bg-white/5 text-white' : 'text-white/70'}`}
                            >
                                <div className="flex items-center gap-3">
                                    <svg className="w-4 h-4 text-white/20 group-hover:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    <span className="text-[11px] font-medium">
                                        {tempDate ? new Date(tempDate).toLocaleDateString() : 'Select date...'}
                                    </span>
                                </div>
                                {tempDate && <span className="text-[9px] text-blue-400 font-bold uppercase">Change</span>}
                            </button>
                            <input
                                ref={dateInputRef}
                                type="datetime-local"
                                className="absolute -z-10 opacity-0 pointer-events-none"
                                style={{ top: 0, left: 0, width: 1, height: 1 }}
                                onChange={(e) => setTempDate(e.target.value)}
                            />
                        </div>

                        {tempDate && (
                            <button
                                onClick={handleConfirmJump}
                                className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white rounded text-[11px] font-bold uppercase tracking-wider shadow-lg transition-colors flex items-center justify-center gap-2"
                            >
                                <span>Jump to Data</span>
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                                </svg>
                            </button>
                        )}
                    </div>

                    <button
                        onClick={handleFirstAvailable}
                        className="w-full px-3 py-2 flex items-center gap-3 text-left hover:bg-white/5 text-white/70 hover:text-white transition-colors group"
                    >
                        <svg className="w-4 h-4 text-white/20 group-hover:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                        <span className="text-[11px] font-medium">Select the first available date</span>
                    </button>

                    <div className="h-[1px] bg-white/5 mx-2 my-1" />

                    <button
                        onClick={handleRandom}
                        className="w-full px-3 py-2 flex items-center gap-3 text-left hover:bg-white/5 text-white/70 hover:text-white transition-colors group"
                    >
                        <svg className="w-4 h-4 text-white/20 group-hover:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                        </svg>
                        <span className="text-[11px] font-medium">Random bar</span>
                    </button>
                </div>
            )}
        </div>
    );
};
