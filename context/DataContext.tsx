import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Candle, Timeframe, Asset } from '../types';
import { DEFAULT_SYMBOL, DEFAULT_TIMEFRAME, DEFAULT_CANDLE_LIMIT, STORAGE_KEYS } from '../config/defaults';
import { useEngine } from './EngineContext';

// =============================================================================
// Types
// =============================================================================

interface DataState {
    currentSymbol: string;
    currentTimeframe: Timeframe;
    chartCandleLimit: number; // Configurable limit for history display
    // history: Candle[]; // REMOVED: Triple State Severed
    isLoading: boolean;
    availableAssets: Asset[];
    isAssetsLoading: boolean;
    syncProgress: number;
}

interface DataContextType {
    state: DataState;
    setSymbol: (symbol: string) => void;
    setTimeframe: (tf: Timeframe) => void;
    setChartLimit: (limit: number) => void;
    loadHistory: (symbol: string, tf: Timeframe) => Promise<void>;
    downloadData: (symbol: string, tf: Timeframe, options?: { limit?: number; start?: Date }) => Promise<void>;
    clearData: (symbol?: string) => Promise<void>;
    purgeOrphanedData: (watchlist: string[]) => Promise<void>;
    loadAssets: () => Promise<Asset[]>;
    discoverAssets: () => Promise<Asset[]>;
    exportData: () => Promise<void>;
}

// =============================================================================
// Constants
// =============================================================================

export const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d'];

// =============================================================================
// Session Persistence Helpers
// =============================================================================

export const loadSessionState = (): { symbol: string; timeframe: Timeframe } => {
    try {
        const symbol = localStorage.getItem(STORAGE_KEYS.CURRENT_SYMBOL) || DEFAULT_SYMBOL;
        const timeframe = (localStorage.getItem(STORAGE_KEYS.CURRENT_TIMEFRAME) as Timeframe) || DEFAULT_TIMEFRAME;
        return { symbol, timeframe };
    } catch {
        return { symbol: DEFAULT_SYMBOL, timeframe: DEFAULT_TIMEFRAME };
    }
};

const saveSessionState = (symbol: string, timeframe: Timeframe): void => {
    try {
        localStorage.setItem(STORAGE_KEYS.CURRENT_SYMBOL, symbol);
        localStorage.setItem(STORAGE_KEYS.CURRENT_TIMEFRAME, timeframe);
    } catch (error) {
        console.warn('Failed to save session state:', error);
    }
};

// =============================================================================
// Context
// =============================================================================

const DataContext = createContext<DataContextType | undefined>(undefined);

// ... (Constants moved down or kept)

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { core } = useEngine();
    const hasInitializedAssets = React.useRef(false);
    const [state, setState] = useState<DataState>(() => {
        const { symbol, timeframe } = loadSessionState();
        return {
            currentSymbol: symbol,
            currentTimeframe: timeframe,
            chartCandleLimit: DEFAULT_CANDLE_LIMIT,
            isLoading: false,
            availableAssets: [],
            isAssetsLoading: false,
            syncProgress: 0,
        };
    });

    // Subscribe to DataInventoryEngine for assets and watchlist
    useEffect(() => {
        const unsubscribe = core.dataInventory.subscribe((inventoryState) => {
            setState(prev => ({
                ...prev,
                availableAssets: inventoryState.availableAssets,
                // syncProgress: inventoryState.syncState.completedTasks / inventoryState.syncState.totalTasks || 0
            }));
        });
        return unsubscribe;
    }, [core]);

    const loadHistory = useCallback(async (symbol: string, tf: Timeframe) => {
        setState(prev => ({ ...prev, isLoading: true }));
        try {
            // Force Headless Engine to Hydrate (Load from DB to RAM)
            // The UI (Chart) will pull from Engine via useEngine()
            const limit = state.chartCandleLimit || undefined;
            // Note: core.hydrate currently loads all? or we need to respect limit? 
            // Core logic manages data. Passing limit might be a future enhancement. 
            // For now, hydration loads standard history.

            // 1. Check if engine already has this data (Hydrated in RAM)
            if (!core.isHydrated(symbol, tf)) {
                await core.hydrate(symbol, tf);
            }

            // 2. Headless Engine Boundary Check
            const boundaries = core.getBoundaries(symbol);
            if (!boundaries.first) {
                console.log(`[DataContext] No cached data for ${symbol} ${tf}, triggering sync...`);
                core.syncManager.enqueue({ symbol, timeframe: tf, priority: 'high' });
            }

            setState(prev => ({
                ...prev,
                isLoading: false,
            }));
        } catch (error) {
            console.error('Failed to load history:', error);
            setState(prev => ({ ...prev, isLoading: false }));
        }
    }, [state.chartCandleLimit, core]);

    const downloadData = useCallback(async (symbol: string, tf: Timeframe, options?: { limit?: number; start?: Date }) => {
        try {
            // "Equilibrium Restoration": Use the central SyncManager instead of direct service call.
            // This ensures the UI properly reflects the "queue" state.
            await core.syncManager.enqueueAndWait({
                symbol,
                timeframe: tf,
                priority: 'high',
                options: options || { limit: 2000 }
            });
        } catch (error) {
            console.error(`Failed to download data for ${symbol} ${tf}:`, error);
            throw error;
        }
    }, []);

    const clearData = useCallback(async (symbol?: string) => {
        await core.db.clearCache(symbol);
        // Notify the system that data was mutated
        core.syncManager.notifyDataChanged(symbol);
    }, [core]);

    const purgeOrphanedData = useCallback(async (watchlist: string[]) => {
        await core.db.purgeOrphanedData(watchlist);
        // Notify global mutation (since multiple symbols might be removed)
        core.syncManager.notifyDataChanged();
    }, [core]);

    const loadAssets = useCallback(async () => {
        // High-speed call for watchlist/cached symbols
        try {
            return await core.dataInventory.loadAssets();
        } catch (error) {
            return [];
        }
    }, [core]);

    const discoverAssets = useCallback(async () => {
        setState(prev => ({ ...prev, isAssetsLoading: true }));
        try {
            const assets = await core.dataInventory.fetchDiscoveryAssets();
            setState(prev => ({ ...prev, isAssetsLoading: false }));
            return assets;
        } catch (error) {
            setState(prev => ({ ...prev, isAssetsLoading: false }));
            return [];
        }
    }, [core]);

    const exportData = useCallback(async () => {
        try {
            console.log('[DataContext] Starting data export...');
            const data = await core.db.exportAllData();

            // @ts-ignore
            const JSZip = (await import('jszip')).default;
            const zip = new JSZip();

            // data: Record<string, Record<string, Candle[]>>
            for (const [symbol, timeframes] of Object.entries(data)) {
                for (const [tf, candles] of Object.entries(timeframes)) {
                    // Convert to desired format: Unix Milliseconds
                    const formattedCandles = candles.map(c => ({
                        time: c.time < 10000000000 ? c.time * 1000 : c.time, // Heuristic: valid till year 2286
                        open: c.open,
                        high: c.high,
                        low: c.low,
                        close: c.close,
                        volume: c.volume
                    }));

                    // Sanitize filename
                    const safeSymbol = symbol.replace(/[^a-zA-Z0-9-]/g, '');
                    const filename = `${safeSymbol}_${tf}.json`;

                    zip.file(filename, JSON.stringify(formattedCandles, null, 2));
                }
            }

            const blob = await zip.generateAsync({ type: 'blob' });
            const url = window.URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = `market-data-export-${new Date().toISOString().slice(0, 10)}.zip`;
            document.body.appendChild(a);
            a.click();

            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            console.log('[DataContext] Data export complete.');
        } catch (error) {
            console.error('[DataContext] Failed to export data:', error);
        }
    }, [core]);

    const setSymbol = useCallback((currentSymbol: string) => {
        // Critical: Update Core's master symbol immediately for priority handling
        core.setMasterSymbol(currentSymbol);

        setState(prev => {
            saveSessionState(currentSymbol, prev.currentTimeframe);
            return { ...prev, currentSymbol };
        });
        // Prioritize this symbol in the sync queue (realtime priority)
        core.syncManager.prioritize(currentSymbol);
        core.syncManager.enqueue({
            symbol: currentSymbol,
            timeframe: state.currentTimeframe,
            priority: 'realtime'
        });
        loadHistory(currentSymbol, state.currentTimeframe);
    }, [loadHistory, state.currentTimeframe, core]);

    const setTimeframe = useCallback((currentTimeframe: Timeframe) => {
        setState(prev => {
            saveSessionState(prev.currentSymbol, currentTimeframe);
            return { ...prev, currentTimeframe, isLoading: true };
        });
        loadHistory(state.currentSymbol, currentTimeframe);
    }, [loadHistory, state.currentSymbol]);

    const setChartLimit = useCallback((chartCandleLimit: number) => {
        setState(prev => ({ ...prev, chartCandleLimit }));
        // Reload with new limit
        loadHistory(state.currentSymbol, state.currentTimeframe);
    }, [loadHistory, state.currentSymbol, state.currentTimeframe]);

    // Initial load and Sync Observation
    useEffect(() => {
        const init = async () => {
            // Ensure Core knows the active symbol immediately
            core.setMasterSymbol(state.currentSymbol);

            // 1. Critical Path: Load History for Chart (Local DB)
            // Fire immediately so the chart gets data ASAP
            loadHistory(state.currentSymbol, state.currentTimeframe);

            // 2. Secondary Path: Load Assets (MetaAPI Connection)
            // Defer this to avoid CPU/Network contention during initial render.
            // This ensures the "First Paint" of the chart is smooth.
            if (!hasInitializedAssets.current) {
                hasInitializedAssets.current = true;
                setTimeout(() => {
                    console.log('[DataContext] Lazy-loading assets/broker connection...');
                    loadAssets();
                }, 2000);
            }
        };
        init();

        // Reactive Bridge: Listen for background sync completion
        const unsubscribeSync = core.syncManager.onSyncComplete(async (symbol, timeframe) => {
            if (symbol === state.currentSymbol && timeframe === state.currentTimeframe) {
                console.log(`[DataContext] Sync complete for ${symbol} ${timeframe}, refreshing engine & history...`);
                // 1. Force Engine to reload this specific timeframe from DB
                await core.hydrate(symbol, timeframe);

                // 2. Refresh local context state (passive view)
                loadHistory(symbol, timeframe);
            }
        });

        // Data Mutation Bridge: Listen for deletions or clears
        // If a mutation affects our current symbol or is a global clear (symbol === undefined),
        // we reset or reload our local history buffer immediately.
        const unsubscribeMutation = core.syncManager.onDataMutation((symbol) => {
            if (!symbol || symbol === state.currentSymbol) {
                console.log(`[DataContext] Data mutated for ${symbol || 'GLOBAL'}, refreshing history...`);
                loadHistory(state.currentSymbol, state.currentTimeframe);
            }
        });

        return () => {
            unsubscribeSync();
            unsubscribeMutation();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.currentSymbol, state.currentTimeframe, loadHistory]);

    const value = React.useMemo(() => ({
        state,
        setSymbol,
        setTimeframe,
        setChartLimit,
        loadHistory,
        downloadData,
        clearData,
        purgeOrphanedData,
        loadAssets,
        discoverAssets,
        exportData
    }), [state, setSymbol, setTimeframe, setChartLimit, loadHistory, downloadData, clearData, purgeOrphanedData, loadAssets, discoverAssets, exportData]);

    return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

// =============================================================================
// Hook
// =============================================================================

export const useData = () => {
    const context = useContext(DataContext);
    if (!context) throw new Error('useData must be used within a DataProvider');
    return context;
};
