
import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Candle, Timeframe } from '../types';
import { ReplayEngine, TF_SECONDS } from '../services/ReplayEngine';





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
    visibleData: Candle[]; // Derived visible history for current timeframe/time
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
            isSelectBarMode: false,
            visibleData: []
        };
    });

    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Persistent ReplayEngine instance
    const engineRef = useRef<ReplayEngine>(new ReplayEngine({}));

    // Keep engine in sync with allHistories
    useEffect(() => {
        engineRef.current = new ReplayEngine(state.allHistories);
    }, [state.allHistories]);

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
                const engine = engineRef.current;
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
            const engine = engineRef.current;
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
            const engine = engineRef.current;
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
            const engine = engineRef.current;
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

    // Centralized visibleData calculation (SINGLE SOURCE OF TRUTH)
    const visibleData = useMemo(() => {
        if (!state.isReplayMode) {
            // In live mode, the full history from DataContext is the visible data
            return dataState.history;
        }
        // In replay mode, use the engine to calculate visible history
        return engineRef.current.getVisibleHistory(state.currentTimeframe, state.currentTime);
    }, [state.isReplayMode, state.currentTimeframe, state.currentTime, state.allHistories, dataState.history]);

    const value = useMemo(() => ({
        state: { ...state, visibleData }, // Inject calculated visibleData into state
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
    }), [state, visibleData, toggleReplay, play, pause, step, seek, jumpToFirstAvailable, jumpToLatestAvailable, jumpToRandomTime, setSpeed, setSkipGaps, setIsSelectBarMode]);

    return <ReplayContext.Provider value={value}>{children}</ReplayContext.Provider>;
};

export const useReplay = () => {
    const context = useContext(ReplayContext);
    if (!context) throw new Error('useReplay must be used within a ReplayProvider');
    return context;
};
