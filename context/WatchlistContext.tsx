import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { getSyncManager, SyncState } from '../services/SyncManager';
import { Asset } from '../types';
import { DEFAULT_WATCHLIST, STORAGE_KEYS } from '../config/defaults';

// =============================================================================
// Constants
// =============================================================================

const WATCHLIST_STORAGE_KEY = STORAGE_KEYS.WATCHLIST;

// =============================================================================
// Types
// =============================================================================

interface WatchlistContextType {
    watchlist: string[];
    addToWatchlist: (symbolId: string) => void;
    removeFromWatchlist: (symbolId: string) => void;
    syncState: SyncState;
    startSync: (availableAssets: Asset[]) => void;
    // Convenience accessor for progress (0-100)
    syncProgress: number;
}

// =============================================================================
// Persistence Helpers
// =============================================================================

const loadWatchlist = (): string[] => {
    try {
        const stored = localStorage.getItem(WATCHLIST_STORAGE_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed;
            }
        }
    } catch (error) {
        console.warn('Failed to load watchlist from localStorage:', error);
    }
    return DEFAULT_WATCHLIST;
};

const saveWatchlist = (watchlist: string[]): void => {
    try {
        localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(watchlist));
    } catch (error) {
        console.warn('Failed to save watchlist to localStorage:', error);
    }
};

// =============================================================================
// Context
// =============================================================================

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

// =============================================================================
// Provider
// =============================================================================

export const WatchlistProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [watchlist, setWatchlist] = useState<string[]>(loadWatchlist);
    const [syncState, setSyncState] = useState<SyncState>(() => getSyncManager().getState());

    // Subscribe to SyncManager state changes
    useEffect(() => {
        const unsubscribe = getSyncManager().subscribe(setSyncState);
        return unsubscribe;
    }, []);

    // Persist watchlist to localStorage whenever it changes
    useEffect(() => {
        saveWatchlist(watchlist);
    }, [watchlist]);

    const addToWatchlist = useCallback((symbolId: string) => {
        setWatchlist(prev => {
            if (prev.includes(symbolId)) return prev;
            const newList = [...prev, symbolId];
            // Enqueue new symbol for background sync
            getSyncManager().enqueueWatchlist([symbolId], ['1h', '15m']);
            return newList;
        });
    }, []);

    const removeFromWatchlist = useCallback((symbolId: string) => {
        setWatchlist(prev => prev.filter(id => id !== symbolId));
    }, []);

    const startSync = useCallback((availableAssets: Asset[]) => {
        if (availableAssets.length === 0) return;
        // Enqueue entire watchlist for background sync
        getSyncManager().enqueueWatchlist(watchlist, ['1h', '15m']);
    }, [watchlist]);

    // Compute progress percentage from syncState
    const syncProgress = syncState.totalTasks > 0
        ? Math.round((syncState.completedTasks / syncState.totalTasks) * 100)
        : (syncState.status === 'idle' ? 100 : 0);

    const value = React.useMemo(() => ({
        watchlist,
        addToWatchlist,
        removeFromWatchlist,
        syncState,
        startSync,
        syncProgress,
    }), [watchlist, addToWatchlist, removeFromWatchlist, syncState, startSync, syncProgress]);

    return <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>;
};

// =============================================================================
// Hook
// =============================================================================

export const useWatchlist = () => {
    const context = useContext(WatchlistContext);
    if (!context) throw new Error('useWatchlist must be used within a WatchlistProvider');
    return context;
};


