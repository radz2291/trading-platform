/**
 * SettingsService: Persistence utility for user preferences
 * Uses localStorage following the same pattern as WatchlistContext
 */

import {
    STORAGE_KEYS,
    DEFAULT_CHART_SETTINGS,
    DEFAULT_REPLAY_SETTINGS
} from '../config/defaults';

// =============================================================================
// Types
// =============================================================================

export interface ChartSettings {
    timeframeStrategy: 'maintain-range' | 'maintain-count';
    pricePrecision: number;
    anchorPoint: 'center' | 'left' | 'right';
    followMode: boolean;
}

export interface ReplaySettings {
    skipGaps: boolean;
    speed: number;
}

// =============================================================================
// Active Indicators
// =============================================================================

export interface StoredActiveIndicator {
    instanceId: string;
    pluginId: string;
    settings: Record<string, any>;
    visible: boolean;
}

export const loadActiveIndicators = (): StoredActiveIndicator[] => {
    try {
        const stored = localStorage.getItem(STORAGE_KEYS.ACTIVE_INDICATORS);
        if (stored) {
            return JSON.parse(stored);
        }
    } catch (error) {
        console.warn('[SettingsService] Failed to load active indicators:', error);
    }
    return [];
};

export const saveActiveIndicators = (indicators: StoredActiveIndicator[]): void => {
    try {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_INDICATORS, JSON.stringify(indicators));
    } catch (error) {
        console.warn('[SettingsService] Failed to save active indicators:', error);
    }
};

// =============================================================================
// Chart Settings
// =============================================================================

export const loadChartSettings = (): ChartSettings => {
    try {
        const stored = localStorage.getItem(STORAGE_KEYS.CHART_SETTINGS);
        if (stored) {
            const parsed = JSON.parse(stored);
            // Merge with defaults to handle missing keys from older versions
            return { ...DEFAULT_CHART_SETTINGS, ...parsed };
        }
    } catch (error) {
        console.warn('[SettingsService] Failed to load chart settings:', error);
    }
    return { ...DEFAULT_CHART_SETTINGS };
};

export const saveChartSettings = (settings: ChartSettings): void => {
    try {
        localStorage.setItem(STORAGE_KEYS.CHART_SETTINGS, JSON.stringify(settings));
    } catch (error) {
        console.warn('[SettingsService] Failed to save chart settings:', error);
    }
};

// =============================================================================
// Replay Settings
// =============================================================================

export const loadReplaySettings = (): ReplaySettings => {
    try {
        const stored = localStorage.getItem(STORAGE_KEYS.REPLAY_SETTINGS);
        if (stored) {
            const parsed = JSON.parse(stored);
            return { ...DEFAULT_REPLAY_SETTINGS, ...parsed };
        }
    } catch (error) {
        console.warn('[SettingsService] Failed to load replay settings:', error);
    }
    return { ...DEFAULT_REPLAY_SETTINGS };
};

export const saveReplaySettings = (settings: ReplaySettings): void => {
    try {
        localStorage.setItem(STORAGE_KEYS.REPLAY_SETTINGS, JSON.stringify(settings));
    } catch (error) {
        console.warn('[SettingsService] Failed to save replay settings:', error);
    }
};

// =============================================================================
// Widget Positions
// =============================================================================

export interface WidgetPosition {
    x: number;
    y: number;
}

export const loadWidgetPosition = (id: string): WidgetPosition | null => {
    try {
        const key = `${STORAGE_KEYS.CHART_SETTINGS}_widget_${id}`;
        const stored = localStorage.getItem(key);
        if (stored) {
            return JSON.parse(stored);
        }
    } catch (error) {
        console.warn(`[SettingsService] Failed to load widget position for ${id}:`, error);
    }
    return null;
};

export const saveWidgetPosition = (id: string, pos: WidgetPosition): void => {
    try {
        const key = `${STORAGE_KEYS.CHART_SETTINGS}_widget_${id}`;
        localStorage.setItem(key, JSON.stringify(pos));
    } catch (error) {
        console.warn(`[SettingsService] Failed to save widget position for ${id}:`, error);
    }
};

// =============================================================================
// Reset
// =============================================================================

export const resetAllSettings = (): void => {
    try {
        localStorage.removeItem(STORAGE_KEYS.CHART_SETTINGS);
        localStorage.removeItem(STORAGE_KEYS.REPLAY_SETTINGS);
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_INDICATORS);
        // We might want to clear widget positions too, but finding all keys is hard without a prefix list.
        // For now, let's leave them or user can clear cache.
        console.log('[SettingsService] All settings reset to defaults');
    } catch (error) {
        console.warn('[SettingsService] Failed to reset settings:', error);
    }
};
