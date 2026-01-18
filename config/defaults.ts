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

// LocalStorage keys for session persistence
export const STORAGE_KEYS = {
    WATCHLIST: 'ara_watchlist',
    CURRENT_SYMBOL: 'ara_current_symbol',
    CURRENT_TIMEFRAME: 'ara_current_timeframe',
} as const;
