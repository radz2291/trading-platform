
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
     * Professional MTF Filter with Best Available Truth (Cascading Aggregation)
     * 1. Get closed candles where time + dur <= currentTime
     * 2. Build the "forming" candle from the most granular available LTF ticks
     */
    getVisibleHistory(timeframe: Timeframe, currentTime: number): Candle[] {
        const data = this.history[timeframe] || [];
        const dur = TF_SECONDS[timeframe];

        // 1. Closed candles
        const closed = data.filter(c => c.time + dur <= currentTime);

        // 2. Forming candle
        if (timeframe === '1m') {
            const current1m = (this.history['1m'] || []).find(c => c.time === currentTime);
            if (current1m) return [...closed, current1m];
            return closed;
        }

        // Find the best available sub-timeframe for aggregation
        const tfs: Timeframe[] = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w', '1mn'];
        const currentIdx = tfs.indexOf(timeframe);
        const subTfs = tfs.slice(0, currentIdx).reverse(); // Try most granular first: ..., 15m, 5m, 1m

        const periodStart = Math.floor(currentTime / dur) * dur;

        for (const subTf of subTfs) {
            const subData = this.history[subTf] || [];
            const ticks = subData.filter(c => c.time >= periodStart && c.time <= currentTime);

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
        }

        return closed;
    }

    /**
     * Finds the next valid timestamp where data exists across any timeframe.
     * Prevents "Ghost Candles" by ensuring the clock only lands on actual data points during gaps.
     */
    findNextValidTime(currentTime: number): number | null {
        const allCandles = Object.values(this.history).flat();
        if (allCandles.length === 0) return null;

        const nextCandles = allCandles
            .filter(c => c.time > currentTime)
            .sort((a, b) => a.time - b.time);

        return nextCandles.length > 0 ? nextCandles[0].time : null;
    }

    /**
     * Updates the current time with boundary checks and timeframe alignment.
     */
    seek(time: number, timeframe?: Timeframe): void {
        const first = this.findFirstAvailableTime();
        const latest = this.findLatestAvailableTime();

        let targetTime = time;

        // Only clamp if we have known data boundaries
        if (first !== null && latest !== null) {
            targetTime = Math.max(first, Math.min(time, latest));
        }

        if (timeframe) {
            const dur = TF_SECONDS[timeframe];
            targetTime = Math.floor(targetTime / dur) * dur;
        }

        this.currentTime = targetTime;
    }

    /**
     * Finds the absolute earliest timestamp.
     * If timeframe is provided, finds the first candle of that timeframe.
     */
    findFirstAvailableTime(timeframe?: Timeframe): number | null {
        if (timeframe) {
            const data = this.history[timeframe] || [];
            if (data.length === 0) return this.findFirstAvailableTime(); // Fallback to absolute earliest
            return data[0].time;
        }

        const allCandles = Object.values(this.history).flat();
        if (allCandles.length === 0) return null;
        return Math.min(...allCandles.map(c => c.time));
    }

    /**
     * Finds the absolute latest timestamp across all available histories.
     */
    findLatestAvailableTime(): number | null {
        const allCandles = Object.values(this.history).flat();
        if (allCandles.length === 0) return null;
        return Math.max(...allCandles.map(c => c.time));
    }
}

// =============================================================================
// Context Types
// =============================================================================

interface ReplayState {
    isReplayMode: boolean;
    currentTime: number;
    isPlaying: boolean;
    speed: number;
    allHistories: Record<string, Candle[]>; // Cache for MTF aggregation
    currentTimeframe: Timeframe;
    skipGaps: boolean;
    isSelectBarMode: boolean;
}

interface ReplayContextType {
    state: ReplayState;
    toggleReplay: (startTime?: number) => void;
    play: () => void;
    pause: () => void;
    step: (direction: number) => void;
    seek: (time: number, timeframe?: Timeframe) => void;
    jumpToFirstAvailable: () => void;
    jumpToLatestAvailable: () => void;
    jumpToRandomTime: () => void;
    setSpeed: (speed: number) => void;
    setSkipGaps: (skip: boolean) => void;
    setIsSelectBarMode: (active: boolean) => void;
}

// =============================================================================
// Provider
// =============================================================================

const ReplayContext = createContext<ReplayContextType | undefined>(undefined);

import { db } from '../services/DatabaseService';
import { useData } from './DataContext';
import { loadReplaySettings, saveReplaySettings } from '../services/SettingsService';

export const ReplayProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { state: dataState } = useData();
    const [state, setState] = useState<ReplayState>(() => {
        const persistedSettings = loadReplaySettings();
        return {
            isReplayMode: false,
            currentTime: 0,
            currentTimeframe: '1m',
            isPlaying: false,
            speed: persistedSettings.speed,
            allHistories: {},
            skipGaps: persistedSettings.skipGaps,
            isSelectBarMode: false
        };
    });

    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Persist replay settings on change (debounced)
    useEffect(() => {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            saveReplaySettings({ skipGaps: state.skipGaps, speed: state.speed });
        }, 500);
        return () => {
            if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        };
    }, [state.skipGaps, state.speed]);

    // Sync timeframe from DataContext
    useEffect(() => {
        setState(prev => ({ ...prev, currentTimeframe: dataState.currentTimeframe }));
    }, [dataState.currentTimeframe]);

    // Cache historical data for all timeframes to support MTF aggregation
    // Defensive check: Only cache if history matches current timeframe to avoid race conditions
    useEffect(() => {
        const history = dataState.history;
        const tf = dataState.currentTimeframe;

        if (history.length > 1) {
            const actualInterval = history[1].time - history[0].time;
            const expectedInterval = TF_SECONDS[tf];

            // Only cache if the data periodicity matches the timeframe label
            if (actualInterval === expectedInterval) {
                setState(prev => ({
                    ...prev,
                    allHistories: {
                        ...prev.allHistories,
                        [tf]: history
                    }
                }));
            }
        }
    }, [dataState.history, dataState.currentTimeframe]);

    // Reset cache on symbol change
    useEffect(() => {
        setState(prev => ({ ...prev, allHistories: {} }));
    }, [dataState.currentSymbol]);

    // Preload 1m history whenever replay mode is active to ensure MTF aggregation works
    useEffect(() => {
        if (state.isReplayMode && dataState.currentSymbol) {
            const loadM1 = async () => {
                const m1Data = await db.getCandles(dataState.currentSymbol, '1m', 5000);
                if (m1Data.length > 0) {
                    setState(prev => ({
                        ...prev,
                        allHistories: {
                            ...prev.allHistories,
                            '1m': m1Data
                        }
                    }));
                }
            };
            loadM1();
        }
    }, [state.isReplayMode, dataState.currentSymbol]);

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
        setState(prev => {
            const nextTime = prev.currentTime + (direction * 60);

            // If skipping gaps and moving forward, jump to next data
            if (prev.skipGaps && direction > 0) {
                const engine = new ReplayEngine(prev.allHistories);
                const visible = engine.getVisibleHistory(prev.currentTimeframe, nextTime);

                // If no data at exactly nextTime, find next
                if (visible.length === 0 || visible[visible.length - 1].time < nextTime) {
                    const jumpTime = engine.findNextValidTime(prev.currentTime);
                    if (jumpTime) return { ...prev, currentTime: jumpTime };
                }
            }

            return {
                ...prev,
                currentTime: nextTime
            };
        });
    }, []);

    const seek = useCallback((time: number, timeframe?: Timeframe) => {
        setState(prev => {
            const engine = new ReplayEngine(prev.allHistories);
            const first = engine.findFirstAvailableTime();
            const latest = engine.findLatestAvailableTime();

            let targetTime = time;

            // Only clamp if we have known boundaries to avoid jumping to 1970 (0)
            if (first !== null && latest !== null) {
                targetTime = Math.max(first, Math.min(time, latest));
            }

            // Align to timeframe boundary if provided
            if (timeframe) {
                const dur = TF_SECONDS[timeframe];
                targetTime = Math.floor(targetTime / dur) * dur;
            }

            return { ...prev, currentTime: targetTime };
        });
    }, []);

    const jumpToFirstAvailable = useCallback(() => {
        setState(prev => {
            const engine = new ReplayEngine(prev.allHistories);
            const first = engine.findFirstAvailableTime(prev.currentTimeframe);
            if (first === null) return prev;

            // Add 50 candle buffer for visual context
            const dur = TF_SECONDS[prev.currentTimeframe];
            const bufferedStart = first + (50 * dur);

            // Ensure we don't jump past latest
            const latest = engine.findLatestAvailableTime() || Infinity;
            const targetTime = Math.min(bufferedStart, latest);

            return { ...prev, isPlaying: false, currentTime: targetTime };
        });
    }, []);

    const jumpToLatestAvailable = useCallback(() => {
        setState(prev => {
            const engine = new ReplayEngine(prev.allHistories);
            const latest = engine.findLatestAvailableTime();
            if (latest === null) return prev;
            return { ...prev, isPlaying: false, currentTime: latest };
        });
    }, []);

    const jumpToRandomTime = useCallback(async () => {
        const stats = await db.getSymbolStats(dataState.currentSymbol);
        const currentTf = state.currentTimeframe;
        const tfStats = stats[currentTf];

        // Fallback: if current TF has no data, try M1
        const effectiveStats = tfStats && tfStats.count >= 10 ? tfStats : stats['1m'];
        if (!effectiveStats || effectiveStats.count < 10) return;

        const tfSeconds = TF_SECONDS[currentTf];

        // Leave buffer at the end (10 candles worth)
        const buffer = tfSeconds * 10;
        const range = effectiveStats.end - effectiveStats.start - buffer;
        if (range <= 0) return;

        const randomOffset = Math.floor(Math.random() * range);
        const rawRandomTime = effectiveStats.start + randomOffset;

        // Align to current timeframe boundaries
        const alignedTime = Math.floor(rawRandomTime / tfSeconds) * tfSeconds;

        setState(prev => ({
            ...prev,
            isReplayMode: true,
            isPlaying: false,
            currentTime: alignedTime
        }));
    }, [dataState.currentSymbol, state.currentTimeframe]);

    const setSkipGaps = useCallback((skipGaps: boolean) => {
        setState(prev => ({ ...prev, skipGaps }));
    }, []);

    const setIsSelectBarMode = useCallback((isSelectBarMode: boolean) => {
        setState(prev => ({ ...prev, isSelectBarMode }));
    }, []);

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
        jumpToFirstAvailable,
        jumpToLatestAvailable,
        jumpToRandomTime,
        setSpeed,
        setSkipGaps,
        setIsSelectBarMode
    }), [state, toggleReplay, play, pause, step, seek, jumpToFirstAvailable, jumpToLatestAvailable, jumpToRandomTime, setSpeed, setSkipGaps, setIsSelectBarMode]);

    return <ReplayContext.Provider value={value}>{children}</ReplayContext.Provider>;
};

export const useReplay = () => {
    const context = useContext(ReplayContext);
    if (!context) throw new Error('useReplay must be used within a ReplayProvider');
    return context;
};
