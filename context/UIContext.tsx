import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from 'react';
import { IndicatorType, DrawingTool } from '../types';
import { loadChartSettings, saveChartSettings, ChartSettings } from '../services/SettingsService';

// =============================================================================
// Types
// =============================================================================

interface UIState {
    activeIndicators: IndicatorType[];
    activeDrawingTool: DrawingTool;
    followMode: boolean;
    pickingPriceFor: string | null; // e.g., 'limitPrice', 'stopLoss', 'takeProfit'
    chartSettings: {
        timeframeStrategy: 'maintain-range' | 'maintain-count';
        pricePrecision: number;
        anchorPoint: 'center' | 'left' | 'right';
    };
}

interface UIContextType {
    state: UIState;
    toggleIndicator: (id: IndicatorType) => void;
    setDrawingTool: (tool: DrawingTool) => void;
    setFollowMode: (follow: boolean) => void;
    setPickingPriceFor: (field: string | null) => void;
    updateChartSettings: (settings: Partial<UIState['chartSettings']>) => void;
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
        return {
            activeIndicators: [],
            activeDrawingTool: 'cursor',
            followMode: persistedChartSettings.followMode ?? true,
            pickingPriceFor: null,
            chartSettings: persistedChartSettings
        };
    });

    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Persist chart settings on change (debounced)
    // We now include 'followMode' in the saved settings
    useEffect(() => {
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = setTimeout(() => {
            saveChartSettings({
                ...state.chartSettings,
                followMode: state.followMode
            });
        }, 500);
        return () => {
            if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        };
    }, [state.chartSettings, state.followMode]);

    const toggleIndicator = useCallback((id: IndicatorType) => {
        setState(prev => ({
            ...prev,
            activeIndicators: prev.activeIndicators.includes(id)
                ? prev.activeIndicators.filter(i => i !== id)
                : [...prev.activeIndicators, id]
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

    const value = React.useMemo(() => ({
        state,
        toggleIndicator,
        setDrawingTool,
        setFollowMode,
        setPickingPriceFor,
        updateChartSettings,
    }), [state, toggleIndicator, setDrawingTool, setFollowMode, setPickingPriceFor, updateChartSettings]);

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
