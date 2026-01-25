import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from 'react';
import { IndicatorType, DrawingTool } from '../types';
import { loadChartSettings, saveChartSettings, ChartSettings } from '../services/SettingsService';

// =============================================================================
// Types
// =============================================================================

interface UIState {
    isReplayMode: boolean;
    replayIndex: number;
    replaySpeed: number;
    isPlaying: boolean;
    activeIndicators: IndicatorType[];
    activeDrawingTool: DrawingTool;
    followMode: boolean;
    chartSettings: {
        timeframeStrategy: 'maintain-range' | 'maintain-count';
        pricePrecision: number;
        anchorPoint: 'center' | 'left' | 'right';
    };
}

interface UIContextType {
    state: UIState;
    toggleReplay: () => void;
    toggleIndicator: (id: IndicatorType) => void;
    setPlayPause: (isPlaying: boolean) => void;
    stepReplay: () => void;
    setDrawingTool: (tool: DrawingTool) => void;
    setReplayIndex: (index: number) => void;
    setFollowMode: (follow: boolean) => void;
    updateChartSettings: (settings: Partial<UIState['chartSettings']>) => void;
}

// =============================================================================
// Context
// =============================================================================

const UIContext = createContext<UIContextType | undefined>(undefined);

// =============================================================================
// Provider
// =============================================================================

import { useData } from './DataContext';
import { useEngine } from './EngineContext';

// ...

export const UIProvider: React.FC<{ children: ReactNode }> = ({
    children
}) => {
    const { state: dataState } = useData();
    const { core } = useEngine();

    // Helper to get length dynamically without triggering re-renders on every tick
    const getHistoryLength = useCallback(() => {
        return core.getDataLength(dataState.currentSymbol, dataState.currentTimeframe);
    }, [core, dataState.currentSymbol, dataState.currentTimeframe]);

    const [state, setState] = useState<UIState>(() => {
        const persistedChartSettings = loadChartSettings();
        return {
            isReplayMode: false,
            replayIndex: 0,
            replaySpeed: 1,
            isPlaying: false,
            activeIndicators: [],
            activeDrawingTool: 'cursor',
            followMode: true,
            chartSettings: persistedChartSettings
        };
    });

    const timerRef = React.useRef<NodeJS.Timeout | null>(null);
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Persist chart settings on change (debounced)
    useEffect(() => {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            saveChartSettings(state.chartSettings);
        }, 500);
        return () => {
            if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        };
    }, [state.chartSettings]);

    const toggleReplay = useCallback(() => {
        const len = getHistoryLength();
        setState(prev => ({
            ...prev,
            isReplayMode: !prev.isReplayMode,
            isPlaying: false,
            replayIndex: prev.isReplayMode ? 0 : Math.max(0, len - 100)
        }));
    }, [getHistoryLength]);

    const toggleIndicator = useCallback((id: IndicatorType) => {
        setState(prev => ({
            ...prev,
            activeIndicators: prev.activeIndicators.includes(id)
                ? prev.activeIndicators.filter(i => i !== id)
                : [...prev.activeIndicators, id]
        }));
    }, []);

    const setPlayPause = useCallback((isPlaying: boolean) => {
        setState(prev => ({ ...prev, isPlaying }));
    }, []);

    const stepReplay = useCallback(() => {
        const len = getHistoryLength();
        setState(prev => {
            if (prev.replayIndex < len) {
                return { ...prev, replayIndex: prev.replayIndex + 1 };
            }
            return { ...prev, isPlaying: false };
        });
    }, [getHistoryLength]);

    const setDrawingTool = useCallback((activeDrawingTool: DrawingTool) => {
        setState(prev => ({ ...prev, activeDrawingTool }));
    }, []);

    const setReplayIndex = useCallback((index: number) => {
        setState(prev => ({ ...prev, replayIndex: index }));
    }, []);

    const setFollowMode = useCallback((followMode: boolean) => {
        setState(prev => ({ ...prev, followMode }));
    }, []);

    const updateChartSettings = useCallback((settings: Partial<UIState['chartSettings']>) => {
        setState(prev => ({
            ...prev,
            chartSettings: { ...prev.chartSettings, ...settings }
        }));
    }, []);

    // Playback Effect
    React.useEffect(() => {
        if (state.isPlaying && state.isReplayMode) {
            const interval = 1000 / state.replaySpeed;
            timerRef.current = setInterval(() => {
                stepReplay();
            }, interval);
        } else {
            if (timerRef.current) clearInterval(timerRef.current);
        }
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [state.isPlaying, state.isReplayMode, state.replaySpeed, stepReplay]);

    const value = React.useMemo(() => ({
        state,
        toggleReplay,
        toggleIndicator,
        setPlayPause,
        stepReplay,
        setDrawingTool,
        setReplayIndex,
        setFollowMode,
        updateChartSettings,
    }), [state, toggleReplay, toggleIndicator, setPlayPause, stepReplay, setDrawingTool, setReplayIndex, setFollowMode, updateChartSettings]);

    return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
};

// =============================================================================
// Hook
// =============================================================================

export const useUI = () => {
    const context = useContext(UIContext);
    if (!context) throw new Error('useUI must be used within a UIProvider');
    return context;
};
