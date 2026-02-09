import { useState, useCallback, useMemo, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useData, useWatchlist, useEngine } from '../context';

interface SyncConfig {
    label: string;
    value: { limit?: number; start?: Date };
}

interface UseLibraryManagementReturn {
    // State
    searchQuery: string;
    setSearchQuery: (q: string) => void;
    expandedSymbol: string | null;
    toggleExpand: (id: string) => void;

    // Data
    librarySymbols: string[];
    filteredSearchResults: any[]; // Ideally Asset type
    allSymbolStats: Record<string, any>;
    globalStats: any;

    // Actions
    fetchStats: (id: string) => Promise<void>;

    // Watchlist
    watchlist: string[];
    addToWatchlist: (id: string) => void;
    removeFromWatchlist: (id: string) => void;
    discoverAssets: () => Promise<any[]>;
}

// Module-level cache removed in favor of Core HydrationEngine

export const useLibraryManagement = (): UseLibraryManagementReturn => {
    const { core } = useEngine();
    const { state, discoverAssets } = useData();
    const { watchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();

    // UI State
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);
    // Initialize from Core Engine Cache
    const [allSymbolStats, setAllSymbolStats] = useState<Record<string, any>>({});

    // Live DB Stats - Passively observed
    const globalStats = useLiveQuery(async () => {
        try {
            return await core.db.getGlobalStats();
        } catch (e) {
            return undefined;
        }
    }, [core], core.hydrationEngine.getCachedGlobalStats());

    // Optimize: Seed the library list immediately from the Watchlist
    const librarySymbols = useMemo(() => {
        const baseSet = new Set(watchlist);
        if (globalStats?.symbols) {
            globalStats.symbols.forEach(s => baseSet.add(s));
        }
        return Array.from(baseSet).sort((a, b) => {
            const aActive = watchlist.includes(a);
            const bActive = watchlist.includes(b);
            if (aActive && !bActive) return -1;
            if (!aActive && bActive) return 1;
            return a.localeCompare(b);
        });
    }, [globalStats, watchlist]);

    // Filter Search Results
    const filteredSearchResults = useMemo(() => {
        return state.availableAssets.filter(asset =>
            asset.symbol.toLowerCase().includes(searchQuery.toLowerCase()) &&
            !librarySymbols.includes(asset.id)
        );
    }, [state.availableAssets, searchQuery, librarySymbols]);

    const fetchStats = useCallback(async (symbolId: string) => {
        // 1. Check if we already have it in local state
        if (allSymbolStats[symbolId]) return;

        // 2. Ask Core Engine (Sync Cache)
        const cached = core.hydrationEngine.getStats(symbolId);

        if (cached) {
            setAllSymbolStats(prev => ({ ...prev, [symbolId]: cached }));
        }
        // If not cached, getStats() already triggered a background fetch.
        // We will receive it via the listener below eventually.
    }, [core, allSymbolStats]);


    // Reactive Listeners: Listen to Hydration Engine (via SyncManager mostly)
    useEffect(() => {
        // We can just listen to SyncManager for updates, as HydrationEngine also listens to it.
        // OR we could expose an event from HydrationEngine.
        // For now, let's keep listening to SyncManager as it is the source of truth for "Data Changed".

        const unsubscribeSync = core.syncManager.onSyncComplete(async (symbol) => {
            // When sync completes, HydrationEngine updates its cache.
            // We can just grab it fresh.
            const stats = await core.db.getSymbolStats(symbol); // Or ask engine
            setAllSymbolStats(prev => ({ ...prev, [symbol]: stats }));
        });

        const unsubscribeMutation = core.syncManager.onDataMutation(async (symbol) => {
            if (symbol) {
                const stats = await core.db.getSymbolStats(symbol);
                setAllSymbolStats(prev => ({ ...prev, [symbol]: stats }));
            }
        });

        // Initial Polish: Check engine cache for all library symbols on mount
        // This ensures if we switched tabs, we get data back instantly.
        const initialStats: Record<string, any> = {};
        librarySymbols.forEach(sym => {
            const stat = core.hydrationEngine.getStats(sym);
            if (stat) initialStats[sym] = stat;
        });
        if (Object.keys(initialStats).length > 0) {
            setAllSymbolStats(prev => ({ ...prev, ...initialStats }));
        }

        return () => {
            unsubscribeSync();
            unsubscribeMutation();
        };
    }, [core, librarySymbols]);

    const toggleExpand = async (symbolId: string) => {
        if (expandedSymbol === symbolId) {
            setExpandedSymbol(null);
            return;
        }
        setExpandedSymbol(symbolId);
        await fetchStats(symbolId);
    };

    return {
        searchQuery,
        setSearchQuery,
        expandedSymbol,
        toggleExpand,
        librarySymbols,
        filteredSearchResults,
        allSymbolStats,
        globalStats,
        fetchStats,
        watchlist,
        addToWatchlist,
        removeFromWatchlist,
        discoverAssets
    };
};
