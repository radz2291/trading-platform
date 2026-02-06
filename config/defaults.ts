/**
 * Platform-wide default values
 * Centralized to avoid hardcoded "magic strings" scattered in logic files
 */

import { Timeframe } from '../types';

// Default trading symbol for new users or when no session state exists
export const DEFAULT_SYMBOL = 'EURUSD';

// Default timeframe
export const DEFAULT_TIMEFRAME: Timeframe = '1h';

// Default watchlist for first-time users
export const DEFAULT_WATCHLIST: string[] = ['EURUSD'];

// Chart candle limits
// Default number of candles to load for chart display (set to 0 for "all available")
export const DEFAULT_CANDLE_LIMIT = 5000;

// Maximum candles the chart can reasonably display without performance issues
export const MAX_CHART_CANDLES = 100000;

// LocalStorage keys for session persistence
export const STORAGE_KEYS = {
    WATCHLIST: 'ara_watchlist',
    CURRENT_SYMBOL: 'ara_current_symbol',
    CURRENT_TIMEFRAME: 'ara_current_timeframe',
    CHART_SETTINGS: 'ara_chart_settings',
    REPLAY_SETTINGS: 'ara_replay_settings',
    ACTIVE_INDICATORS: 'ara_active_indicators',
} as const;

// Default chart settings (matches UIContext initial state)
export const DEFAULT_CHART_SETTINGS = {
    timeframeStrategy: 'maintain-range' as const,
    pricePrecision: 5,
    anchorPoint: 'center' as const,
    followMode: true,
};

// Default replay settings
export const DEFAULT_REPLAY_SETTINGS = {
    skipGaps: true,
    speed: 1,
};
