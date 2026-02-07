import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from 'react';
import { IndicatorType, DrawingTool } from '../types';
import {
    loadChartSettings, saveChartSettings,
    loadActiveIndicators, saveActiveIndicators,
    ChartSettings
} from '../services/SettingsService';

// =============================================================================
// Types
// =============================================================================

// import { v4 as uuidv4 } from 'uuid'; // Removed in favor of native API

// ... (imports)

// =============================================================================
// Types
// =============================================================================

export interface ActiveIndicator {
    instanceId: string; // Unique ID for this specific instance on the chart
    pluginId: string;   // The type of indicator (e.g., 'demo-rsi')
    settings: Record<string, any>; // User configuration
    visible: boolean;
}

interface UIState {
    activeIndicators: ActiveIndicator[]; // CHANGED: string[] -> ActiveIndicator[]
    activeDrawingTool: DrawingTool;
    followMode: boolean;
    pickingPriceFor: string | null;
    chartSettings: {
        timeframeStrategy: 'maintain-range' | 'maintain-count';
        pricePrecision: number;
        anchorPoint: 'center' | 'left' | 'right';
    };
}

interface UIContextType {
    state: UIState;
    toggleIndicator: (pluginId: string) => void;
    updateIndicatorSettings: (instanceId: string, settings: Partial<Record<string, any>>) => void;
    setDrawingTool: (tool: DrawingTool) => void;
    setFollowMode: (follow: boolean) => void;
    setPickingPriceFor: (field: string | null) => void;
    updateChartSettings: (settings: Partial<UIState['chartSettings']>) => void;
    setIndicatorVisibility: (instanceId: string, visible: boolean) => void;
}

// =============================================================================
// Context
// =============================================================================

const UIContext = createContext<UIContextType | undefined>(undefined);

// =============================================================================
// Provider
// =============================================================================

export const UIProvider: React.FC<{ children: ReactNode }> = ({
    children
}) => {
    const [state, setState] = useState<UIState>(() => {
        const persistedChartSettings = loadChartSettings();
        const persistedIndicators = loadActiveIndicators();
        return {
            activeIndicators: persistedIndicators,
            activeDrawingTool: 'cursor',
            followMode: persistedChartSettings.followMode ?? true,
            pickingPriceFor: null,
            chartSettings: persistedChartSettings
        };
    });

    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Persist chart settings and indicators on change (debounced)
    useEffect(() => {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            saveChartSettings({
                ...state.chartSettings,
                followMode: state.followMode
            });
            saveActiveIndicators(state.activeIndicators);
        }, 500);
        return () => {
            if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        };
    }, [state.chartSettings, state.followMode, state.activeIndicators]);

    const toggleIndicator = useCallback((pluginId: string) => {
        setState(prev => {
            const existingIndex = prev.activeIndicators.findIndex(i => i.pluginId === pluginId);

            if (existingIndex >= 0) {
                // Remove
                const newIndicators = [...prev.activeIndicators];
                newIndicators.splice(existingIndex, 1);
                return { ...prev, activeIndicators: newIndicators };
            } else {
                // Add
                const newIndicator: ActiveIndicator = {
                    instanceId: crypto.randomUUID(),
                    pluginId: pluginId,
                    settings: {}, // start with empty, engine uses defaults
                    visible: true
                };
                return { ...prev, activeIndicators: [...prev.activeIndicators, newIndicator] };
            }
        });
    }, []);

    const updateIndicatorSettings = useCallback((instanceId: string, newSettings: Partial<Record<string, any>>) => {
        setState(prev => ({
            ...prev,
            activeIndicators: prev.activeIndicators.map(ind =>
                ind.instanceId === instanceId
                    ? { ...ind, settings: { ...ind.settings, ...newSettings } }
                    : ind
            )
        }));
    }, []);

    const setDrawingTool = useCallback((activeDrawingTool: DrawingTool) => {
        setState(prev => ({ ...prev, activeDrawingTool }));
    }, []);

    const setFollowMode = useCallback((followMode: boolean) => {
        setState(prev => ({ ...prev, followMode }));
    }, []);

    const setPickingPriceFor = useCallback((field: string | null) => {
        setState(prev => ({ ...prev, pickingPriceFor: field }));
    }, []);

    const updateChartSettings = useCallback((settings: Partial<UIState['chartSettings']>) => {
        setState(prev => ({
            ...prev,
            chartSettings: { ...prev.chartSettings, ...settings }
        }));
    }, []);

    const setIndicatorVisibility = useCallback((instanceId: string, visible: boolean) => {
        setState(prev => ({
            ...prev,
            activeIndicators: prev.activeIndicators.map(ind =>
                ind.instanceId === instanceId
                    ? { ...ind, visible }
                    : ind
            )
        }));
    }, []);

    const value = React.useMemo(() => ({
        state,
        toggleIndicator,
        updateIndicatorSettings,
        setDrawingTool,
        setFollowMode,
        setPickingPriceFor,
        updateChartSettings,
        setIndicatorVisibility
    }), [state, toggleIndicator, updateIndicatorSettings, setDrawingTool, setFollowMode, setPickingPriceFor, updateChartSettings, setIndicatorVisibility]);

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
