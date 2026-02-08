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

export const useLibraryManagement = (): UseLibraryManagementReturn => {
    const { core } = useEngine();
    const { state, discoverAssets } = useData();
    const { watchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();

    // UI State
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);
    const [allSymbolStats, setAllSymbolStats] = useState<Record<string, any>>({});

    // Live DB Stats
    const globalStats = useLiveQuery(async () => {
        return await core.db.getGlobalStats();
    }, [core]);

    // Memoized Symbols List
    const librarySymbols = useMemo(() => {
        const storedSymbols = globalStats?.symbols || [];
        const uniqueSymbols = Array.from(new Set([...watchlist, ...storedSymbols]));
        return uniqueSymbols.sort((a, b) => {
            const aActive = watchlist.includes(a);
            const bActive = watchlist.includes(b);
            if (aActive && !bActive) return -1;
            if (!aActive && bActive) return 1;
            return a.localeCompare(b);
        });
    }, [globalStats, watchlist]);

    // Memoized Search Results
    const filteredSearchResults = useMemo(() => {
        return state.availableAssets.filter(asset =>
            asset.symbol.toLowerCase().includes(searchQuery.toLowerCase()) &&
            !librarySymbols.includes(asset.id)
        );
    }, [state.availableAssets, searchQuery, librarySymbols]);

    const fetchStats = useCallback(async (symbolId: string) => {
        const stats = await core.db.getSymbolStats(symbolId);
        setAllSymbolStats(prev => ({
            ...prev,
            [symbolId]: stats
        }));
    }, [core]);

    // Reactive Listeners for Stats Updates
    useEffect(() => {
        const unsubscribeSync = core.syncManager.onSyncComplete((symbol, _timeframe) => {
            if (expandedSymbol && symbol === expandedSymbol) {
                fetchStats(symbol);
            }
        });

        const unsubscribeMutation = core.syncManager.onDataMutation((symbol) => {
            if (expandedSymbol && (!symbol || symbol === expandedSymbol)) {
                fetchStats(expandedSymbol);
            }
        });

        return () => {
            unsubscribeSync();
            unsubscribeMutation();
        };
    }, [expandedSymbol, fetchStats, core]);

    // Initial load of stats for visible items
    useEffect(() => {
        // Fetch stats for expanded item or important ones
        // In the original, it fetched for ALL library symbols. 
        // We should be careful about performance here.
        // Let's stick to original behavior for now but maybe optimize later?
        // Original: librarySymbols.forEach...
        // This might be heavy if many symbols. 
        // Optimization: Only fetch if we are actually displaying them?
        // For now, let's replicate original behavior to ensure no regression in data availability.
        librarySymbols.forEach(id => {
            if (!allSymbolStats[id]) fetchStats(id);
        });
    }, [librarySymbols, fetchStats, allSymbolStats]);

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
