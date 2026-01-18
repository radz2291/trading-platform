import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { metaApiService } from '../services/MetaApiService';
import { META_API_CONFIG } from '../config';
import { WatchlistSyncService } from '../services/WatchlistSyncService';
import { Asset } from '../types';

// =============================================================================
// Types
// =============================================================================

interface WatchlistContextType {
    watchlist: string[];
    addToWatchlist: (symbolId: string) => void;
    removeFromWatchlist: (symbolId: string) => void;
    syncProgress: number;
    startSync: (availableAssets: Asset[]) => void;
}

// =============================================================================
// Context
// =============================================================================

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

// =============================================================================
// Provider
// =============================================================================

export const WatchlistProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [watchlist, setWatchlist] = useState<string[]>(['EURUSD']);
    const [syncProgress, setSyncProgress] = useState(0);
    const syncServiceRef = React.useRef<WatchlistSyncService | null>(null);

    const addToWatchlist = useCallback((symbolId: string) => {
        setWatchlist(prev => {
            if (prev.includes(symbolId)) return prev;
            const newList = [...prev, symbolId];
            syncServiceRef.current?.updateWatchlist(newList);
            return newList;
        });
    }, []);

    const removeFromWatchlist = useCallback((symbolId: string) => {
        setWatchlist(prev => {
            const newList = prev.filter(id => id !== symbolId);
            syncServiceRef.current?.updateWatchlist(newList);
            return newList;
        });
    }, []);

    const startSync = useCallback((availableAssets: Asset[]) => {
        if (syncServiceRef.current) return; // Already initialized

        const service = metaApiService(META_API_CONFIG.token, META_API_CONFIG.accountId);
        syncServiceRef.current = new WatchlistSyncService(
            service,
            watchlist,
            ['1h', '15m'],
            setSyncProgress
        );

        if (availableAssets.length > 0) {
            syncServiceRef.current.startSync();
        }
    }, [watchlist]);

    const value = React.useMemo(() => ({
        watchlist,
        addToWatchlist,
        removeFromWatchlist,
        syncProgress,
        startSync,
    }), [watchlist, addToWatchlist, removeFromWatchlist, syncProgress, startSync]);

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
