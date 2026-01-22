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
}

export interface ReplaySettings {
    skipGaps: boolean;
    speed: number;
}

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
// Reset
// =============================================================================

export const resetAllSettings = (): void => {
    try {
        localStorage.removeItem(STORAGE_KEYS.CHART_SETTINGS);
        localStorage.removeItem(STORAGE_KEYS.REPLAY_SETTINGS);
        console.log('[SettingsService] All settings reset to defaults');
    } catch (error) {
        console.warn('[SettingsService] Failed to reset settings:', error);
    }
};
