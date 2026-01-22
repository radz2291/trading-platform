import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Candle, Timeframe, Asset } from '../types';
import { metaApiService } from '../services/MetaApiService';
import { META_API_CONFIG } from '../config';
import { db } from '../services/DatabaseService';
import { getSyncManager } from '../services/SyncManager';
import { DEFAULT_SYMBOL, DEFAULT_TIMEFRAME, DEFAULT_CANDLE_LIMIT, STORAGE_KEYS } from '../config/defaults';

// =============================================================================
// Types
// =============================================================================

interface DataState {
    currentSymbol: string;
    currentTimeframe: Timeframe;
    chartCandleLimit: number; // Configurable limit for history display
    history: Candle[];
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
}

// =============================================================================
// Context
// =============================================================================

const DataContext = createContext<DataContextType | undefined>(undefined);

export const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d'];

// =============================================================================
// Session Persistence Helpers
// =============================================================================

const loadSessionState = (): { symbol: string; timeframe: Timeframe } => {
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
// Provider
// =============================================================================

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [state, setState] = useState<DataState>(() => {
        const { symbol, timeframe } = loadSessionState();
        return {
            currentSymbol: symbol,
            currentTimeframe: timeframe,
            chartCandleLimit: DEFAULT_CANDLE_LIMIT,
            history: [],
            isLoading: false,
            availableAssets: [],
            isAssetsLoading: true,
            syncProgress: 0,
        };
    });

    const loadHistory = useCallback(async (symbol: string, tf: Timeframe) => {
        setState(prev => ({ ...prev, isLoading: true }));
        try {
            // Fetch from local DB (already synced) with configurable limit
            // Limit of 0 means "all available"
            const limit = state.chartCandleLimit || undefined;
            const data = await db.getCandles(symbol, tf, limit);

            // If no cached data, trigger a background sync and show empty
            if (data.length === 0) {
                console.log(`[DataContext] No cached data for ${symbol} ${tf}, triggering sync...`);
                getSyncManager().enqueue({ symbol, timeframe: tf, priority: 'high' });
            }

            setState(prev => ({
                ...prev,
                history: data,
                isLoading: false,
            }));
        } catch (error) {
            console.error('Failed to load history:', error);
            setState(prev => ({ ...prev, isLoading: false }));
        }
    }, [state.chartCandleLimit]);

    const downloadData = useCallback(async (symbol: string, tf: Timeframe, options?: { limit?: number; start?: Date }) => {
        try {
            // "Equilibrium Restoration": Use the central SyncManager instead of direct service call.
            // This ensures the UI properly reflects the "queue" state.
            await getSyncManager().enqueueAndWait({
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
        await db.clearCache(symbol);
        // Notify the system that data was mutated
        getSyncManager().notifyDataChanged(symbol);
    }, []);

    const purgeOrphanedData = useCallback(async (watchlist: string[]) => {
        await db.purgeOrphanedData(watchlist);
        // Notify global mutation (since multiple symbols might be removed)
        getSyncManager().notifyDataChanged();
    }, []);

    const loadAssets = useCallback(async () => {
        setState(prev => ({ ...prev, isAssetsLoading: true }));
        try {
            const service = metaApiService(META_API_CONFIG.token, META_API_CONFIG.accountId);
            const symbols = await service.getSymbols();
            const mappedAssets = symbols.map(s => ({
                id: s,
                name: s.replace('.c', ''),
                symbol: s,
                price: 0,
                change: 0
            }));
            setState(prev => ({
                ...prev,
                availableAssets: mappedAssets,
                isAssetsLoading: false
            }));
            return mappedAssets;
        } catch (error) {
            console.error('Failed to load assets:', error);
            setState(prev => ({ ...prev, isAssetsLoading: false }));
            return [];
        }
    }, []);

    const setSymbol = useCallback((currentSymbol: string) => {
        setState(prev => {
            saveSessionState(currentSymbol, prev.currentTimeframe);
            return { ...prev, currentSymbol };
        });
        // Prioritize this symbol in the sync queue (realtime priority)
        getSyncManager().prioritize(currentSymbol);
        getSyncManager().enqueue({
            symbol: currentSymbol,
            timeframe: state.currentTimeframe,
            priority: 'realtime'
        });
        loadHistory(currentSymbol, state.currentTimeframe);
    }, [loadHistory, state.currentTimeframe]);

    const setTimeframe = useCallback((currentTimeframe: Timeframe) => {
        setState(prev => {
            saveSessionState(prev.currentSymbol, currentTimeframe);
            return { ...prev, currentTimeframe, history: [], isLoading: true };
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
            await loadAssets();
            loadHistory(state.currentSymbol, state.currentTimeframe);
        };
        init();

        // Reactive Bridge: Listen for background sync completion
        const unsubscribeSync = getSyncManager().onSyncComplete((symbol, timeframe) => {
            if (symbol === state.currentSymbol && timeframe === state.currentTimeframe) {
                console.log(`[DataContext] Sync complete for ${symbol} ${timeframe}, refreshing history...`);
                loadHistory(symbol, timeframe);
            }
        });

        // Data Mutation Bridge: Listen for deletions or clears
        // If a mutation affects our current symbol or is a global clear (symbol === undefined),
        // we reset or reload our local history buffer immediately.
        const unsubscribeMutation = getSyncManager().onDataMutation((symbol) => {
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
    }), [state, setSymbol, setTimeframe, setChartLimit, loadHistory, downloadData, clearData, purgeOrphanedData, loadAssets]);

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
