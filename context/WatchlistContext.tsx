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
    useEffect(() => {
        if (state.watchlist.length > 0) {
            console.log(`[WatchlistContext] Syncing Engine hydration for: ${state.watchlist.join(', ')}`);
            core.initialize(state.watchlist, '1h');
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


