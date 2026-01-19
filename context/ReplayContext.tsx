
import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Candle, Timeframe } from '../types';

// =============================================================================
// Constants & Utilities
// =============================================================================

export const TF_SECONDS: Record<Timeframe, number> = {
    '1m': 60,
    '5m': 300,
    '15m': 900,
    '30m': 1800,
    '1h': 3600,
    '4h': 14400,
    '1d': 86400,
    '1w': 604800,
    '1mn': 2592000,
};

/**
 * ReplayEngine: Pure logic for handling temporal navigation and MTF sync.
 * Separated from React for TDD reliability.
 */
export class ReplayEngine {
    private currentTime: number = 0;

    constructor(private history: Record<string, Candle[]> = {}) {
        // Default to the first candle of 1m history if available
        if (history['1m'] && history['1m'].length > 0) {
            this.currentTime = history['1m'][0].time;
        }
    }

    getCurrentTime(): number {
        return this.currentTime;
    }

    setCurrentTime(time: number): void {
        this.currentTime = time;
    }

    stepForward(): void {
        this.currentTime += 60; // Base unit is always 1 minute
    }

    stepBackward(): void {
        this.currentTime -= 60;
    }

    /**
     * Professional MTF Filter with Dynamic Aggregator
     * 1. Get closed candles where time + dur <= currentTime
     * 2. Build the "forming" candle from 1m ticks for the current interval
     */
    getVisibleHistory(timeframe: Timeframe, currentTime: number): Candle[] {
        const data = this.history[timeframe] || [];
        const dur = TF_SECONDS[timeframe];

        // 1. Closed candles
        const closed = data.filter(c => c.time + dur <= currentTime);

        // 2. Forming candle (only for timeframes > 1m)
        if (timeframe === '1m') {
            // For 1m, "forming" is just the current candle if we are at or past its start
            // but the user expects the active price to move.
            // Let's see if we have 1m data for this exact timestamp
            const current1m = (this.history['1m'] || []).find(c => c.time === currentTime);
            if (current1m) return [...closed, current1m];
            return closed;
        }

        // For HTF (5m, 1h, etc.)
        const periodStart = Math.floor(currentTime / dur) * dur;
        const ticks = (this.history['1m'] || []).filter(c => c.time >= periodStart && c.time <= currentTime);

        if (ticks.length > 0) {
            const forming: Candle = {
                time: periodStart,
                open: ticks[0].open,
                high: Math.max(...ticks.map(t => t.high)),
                low: Math.min(...ticks.map(t => t.low)),
                close: ticks[ticks.length - 1].close,
                volume: ticks.reduce((sum, t) => sum + (t.volume || 0), 0)
            };
            return [...closed, forming];
        }

        return closed;
    }
}

// =============================================================================
// Context Types
// =============================================================================

interface ReplayState {
    isReplayMode: boolean;
    currentTime: number;
    currentTimeframe: Timeframe;
    isPlaying: boolean;
    speed: number;
}

interface ReplayContextType {
    state: ReplayState;
    toggleReplay: (startTime?: number) => void;
    play: () => void;
    pause: () => void;
    step: (direction: number) => void;
    seek: (time: number) => void;
    jumpToRandomTime: () => void;
    setSpeed: (speed: number) => void;
}

// =============================================================================
// Provider
// =============================================================================

const ReplayContext = createContext<ReplayContextType | undefined>(undefined);

import { db } from '../services/DatabaseService';
import { useData } from './DataContext';

export const ReplayProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { state: dataState } = useData();
    const [state, setState] = useState<ReplayState>({
        isReplayMode: false,
        currentTime: 0,
        currentTimeframe: '1m',
        isPlaying: false,
        speed: 1, // candles per second (approx)
    });

    const timerRef = useRef<NodeJS.Timeout | null>(null);

    // Sync timeframe from DataContext
    useEffect(() => {
        setState(prev => ({ ...prev, currentTimeframe: dataState.currentTimeframe }));
    }, [dataState.currentTimeframe]);

    const toggleReplay = useCallback((startTime?: number) => {
        setState(prev => {
            const isEntering = !prev.isReplayMode;
            let time = startTime || prev.currentTime;

            // If entering and no time set, default to 100 candles back
            if (isEntering && time === 0 && dataState.history.length > 0) {
                const idx = Math.max(0, dataState.history.length - 100);
                time = dataState.history[idx].time;
            }

            return {
                ...prev,
                isReplayMode: isEntering,
                isPlaying: false,
                currentTime: time
            };
        });
    }, [dataState.history]);

    const play = useCallback(() => setState(prev => ({ ...prev, isPlaying: true })), []);
    const pause = useCallback(() => setState(prev => ({ ...prev, isPlaying: false })), []);

    const step = useCallback((direction: number) => {
        setState(prev => ({
            ...prev,
            currentTime: prev.currentTime + (direction * 60)
        }));
    }, []);

    const seek = useCallback((time: number) => {
        setState(prev => ({ ...prev, currentTime: time }));
    }, []);

    const jumpToRandomTime = useCallback(async () => {
        const stats = await db.getSymbolStats(dataState.currentSymbol);
        const m1 = stats['1m'];
        if (!m1 || m1.count < 200) return;

        // Pick a random time between start and 100 mins before end
        const range = m1.end - m1.start - (100 * 60);
        const randomOffset = Math.floor(Math.random() * range);
        const randomTime = m1.start + randomOffset;

        setState(prev => ({
            ...prev,
            isReplayMode: true,
            isPlaying: false,
            currentTime: randomTime
        }));
    }, [dataState.currentSymbol]);

    const setSpeed = useCallback((speed: number) => {
        setState(prev => ({ ...prev, speed }));
    }, []);

    // Playback Engine Effect
    useEffect(() => {
        if (state.isReplayMode && state.isPlaying) {
            const interval = 1000 / state.speed;
            timerRef.current = setInterval(() => {
                step(1);
            }, interval);
        } else {
            if (timerRef.current) clearInterval(timerRef.current);
        }
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [state.isReplayMode, state.isPlaying, state.speed, step]);

    const value = useMemo(() => ({
        state,
        toggleReplay,
        play,
        pause,
        step,
        seek,
        jumpToRandomTime,
        setSpeed
    }), [state, toggleReplay, play, pause, step, seek, jumpToRandomTime, setSpeed]);

    return <ReplayContext.Provider value={value}>{children}</ReplayContext.Provider>;
};

export const useReplay = () => {
    const context = useContext(ReplayContext);
    if (!context) throw new Error('useReplay must be used within a ReplayProvider');
    return context;
};
