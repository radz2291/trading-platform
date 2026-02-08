import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { SyncState } from '../services/SyncManager';
import { Asset } from '../types';
import { useEngine } from './EngineContext';
import { DataInventoryState } from '../services/engine/DataInventoryEngine';

interface WatchlistContextType {
    watchlist: string[];
    addToWatchlist: (symbolId: string) => void;
    removeFromWatchlist: (symbolId: string) => void;
    syncState: SyncState;
    startSync: (availableAssets: Asset[]) => void;
    syncProgress: number;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

export const WatchlistProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    // Access the Headless Core
    const { core } = useEngine();

    // Initial state from the engine
    const [state, setState] = useState<DataInventoryState>(core.dataInventory.getState());

    // Subscribe to Engine events
    useEffect(() => {
        const unsubscribe = core.dataInventory.subscribe(setState);
        return unsubscribe;
    }, [core]);

    // Automatic Hydration Bridge:
    // This ensures that any symbol in the DataInventory watchlist is 
    // also hydrated in the TradingEngineCore, making it visible to the Scanner.
    const lastSyncedWatchlistRef = React.useRef<string>('');

    useEffect(() => {
        const currentWatchlistStr = state.watchlist.slice().sort().join(',');

        if (state.watchlist.length > 0 && currentWatchlistStr !== lastSyncedWatchlistRef.current) {
            // Priority Optimization: Defer full watchlist hydration to allow 
            // the active symbol (handled by DataContext) to load first.
            const timer = setTimeout(() => {
                console.log(`[WatchlistContext] Syncing Engine hydration for: ${state.watchlist.join(', ')}`);
                core.initialize(state.watchlist, '1h');
                lastSyncedWatchlistRef.current = currentWatchlistStr;
            }, 2000); // Increased to 2s to ensure it really is background/idle
            return () => clearTimeout(timer);
        }
    }, [core, state.watchlist]);

    // Forward Actions to the Engine
    const addToWatchlist = useCallback((symbolId: string) => {
        core.dataInventory.addToWatchlist(symbolId);
    }, [core]);

    const removeFromWatchlist = useCallback((symbolId: string) => {
        core.dataInventory.removeFromWatchlist(symbolId);
    }, [core]);

    const startSync = useCallback((availableAssets: Asset[]) => {
        const watchlist = core.dataInventory.getWatchlist();
        if (watchlist.length === 0) return;
        core.syncManager.enqueueWatchlist(watchlist, ['1m', '15m', '1h']);
    }, [core]);

    // Compute progress (Read-only view of Engine state)
    const syncProgress = state.syncState.totalTasks > 0
        ? Math.round((state.syncState.completedTasks / state.syncState.totalTasks) * 100)
        : (state.syncState.status === 'idle' ? 100 : 0);

    const value = React.useMemo(() => ({
        watchlist: state.watchlist,
        addToWatchlist,
        removeFromWatchlist,
        syncState: state.syncState,
        startSync,
        syncProgress,
    }), [state.watchlist, addToWatchlist, removeFromWatchlist, state.syncState, startSync, syncProgress]);

    return <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>;
};

export const useWatchlist = () => {
    const context = useContext(WatchlistContext);
    if (!context) throw new Error('useWatchlist must be used within a WatchlistProvider');
    return context;
};


