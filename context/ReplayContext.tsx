
import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Candle, Timeframe } from '../types';
import { TradingEngineCore, EngineState } from '../services/engine/TradingEngineCore';
import { PortfolioState } from '../services/engine/PortfolioEngine';
import { useData } from './DataContext';
import { useEngine } from './EngineContext';
import { loadReplaySettings, saveReplaySettings } from '../services/SettingsService';

interface ReplayState {
    isReplayMode: boolean;
    currentTime: number;
    isPlaying: boolean;
    speed: number;
    currentTimeframe: Timeframe;
    skipGaps: boolean;
    isSelectBarMode: boolean;
    visibleData: Candle[];
    portfolio?: PortfolioState;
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

const ReplayContext = createContext<ReplayContextType | undefined>(undefined);

export const ReplayProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { state: dataState } = useData();
    const persistedSettings = useMemo(() => loadReplaySettings(), []);

    // Get singleton core from EngineProvider
    const { core } = useEngine();

    const [state, setState] = useState<ReplayState>({
        isReplayMode: false,
        currentTime: 0,
        currentTimeframe: '1m',
        isPlaying: false,
        speed: persistedSettings.speed,
        skipGaps: persistedSettings.skipGaps ?? true,
        isSelectBarMode: false,
        visibleData: []
    });

    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Engine -> Context State Bridge
    useEffect(() => {
        const unsubscribe = core.subscribe((engineState: EngineState) => {
            setState(prev => {
                // Determine truth based on latest dataState
                const symbol = dataState.currentSymbol;
                const timeframe = dataState.currentTimeframe;

                // Guard: If engine hasn't loaded this symbol yet, don't clear the view
                // unless we are specifically switching symbols.
                if (!engineState.watchlist.includes(symbol)) {
                    return { ...prev, ...engineState };
                }

                const visibleData = core.getVisibleData(symbol, timeframe, engineState.currentTime);
                return {
                    ...prev,
                    currentTime: engineState.currentTime,
                    isPlaying: engineState.isPlaying,
                    portfolio: engineState.portfolio,
                    visibleData
                };
            });
        });
        return () => unsubscribe();
    }, [core, dataState.currentSymbol, dataState.currentTimeframe]);

    // Hydration Sync
    useEffect(() => {
        if (dataState.currentSymbol) {
            core.initialize([dataState.currentSymbol], dataState.currentTimeframe)
                .then(() => {
                    // If we just entered or switched symbol, align time to latest 
                    // (unless specifically seeking)
                    if (state.currentTime === 0) {
                        const boundaries = core.getBoundaries(dataState.currentSymbol);
                        if (boundaries.latest) {
                            core.tick(boundaries.latest);
                        }
                    }
                });
        }
    }, [core, dataState.currentSymbol, dataState.currentTimeframe]);

    // Persist replay settings on change
    useEffect(() => {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            saveReplaySettings({ skipGaps: state.skipGaps, speed: state.speed });
        }, 500);
        return () => { if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current); };
    }, [state.skipGaps, state.speed]);

    const toggleReplay = useCallback((startTime?: number) => {
        let isEnteringMode = false;
        let targetTime = 0;

        setState(prev => {
            const isEntering = !prev.isReplayMode;
            isEnteringMode = isEntering;
            let time = startTime || prev.currentTime;

            if (isEntering && time === 0) {
                const symbol = dataState.currentSymbol;
                const tf = dataState.currentTimeframe;
                const len = core.getDataLength(symbol, tf);
                if (len > 0) {
                    const idx = Math.max(0, len - 100);
                    const candle = core.getCandleAt(symbol, tf, idx);
                    if (candle) time = candle.time;
                }
            }
            targetTime = time;
            return { ...prev, isReplayMode: isEntering };
        });

        // Run side effects AFTER setState call
        if (isEnteringMode) {
            core.tick(targetTime);
        }
    }, [core, dataState.currentSymbol, dataState.currentTimeframe]);

    const play = useCallback(() => core.play(), [core]);
    const pause = useCallback(() => core.pause(), [core]);
    const setSpeed = useCallback((s: number) => {
        setState(prev => ({ ...prev, speed: s }));
        core.setSpeed(s);
    }, [core]);

    const step = useCallback((direction: number) => {
        // Natural step using MarketEngine's valid times
        core.tick();
    }, [core]);

    const seek = useCallback((time: number) => core.tick(time), [core]);

    const jumpToFirstAvailable = useCallback(() => {
        const boundaries = core.getBoundaries(dataState.currentSymbol);
        if (boundaries.first) core.tick(boundaries.first);
    }, [core, dataState.currentSymbol]);

    const jumpToLatestAvailable = useCallback(() => {
        const boundaries = core.getBoundaries(dataState.currentSymbol);
        if (boundaries.latest) core.tick(boundaries.latest);
    }, [core, dataState.currentSymbol]);

    const jumpToRandomTime = useCallback(async () => {
        const stats = await core.db.getSymbolStats(dataState.currentSymbol);
        const tfStats = stats[dataState.currentTimeframe];
        if (tfStats && tfStats.count > 10) {
            const range = tfStats.end - tfStats.start;
            const randomTime = tfStats.start + Math.floor(Math.random() * range);
            core.tick(randomTime);
        }
    }, [core.db, dataState.currentSymbol, dataState.currentTimeframe]);

    const setSkipGaps = useCallback((skipGaps: boolean) => {
        setState(prev => ({ ...prev, skipGaps }));
    }, []);

    const setIsSelectBarMode = useCallback((isSelectBarMode: boolean) => {
        setState(prev => ({ ...prev, isSelectBarMode }));
    }, []);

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
