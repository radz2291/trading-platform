import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Candle, Timeframe, Asset } from '../types';
import { metaApiService } from '../services/MetaApiService';
import { META_API_CONFIG } from '../config';
import { db } from '../services/DatabaseService';
import { getSyncManager } from '../services/SyncManager';
import { DEFAULT_SYMBOL, DEFAULT_TIMEFRAME, STORAGE_KEYS } from '../config/defaults';

// =============================================================================
// Types
// =============================================================================

interface DataState {
    currentSymbol: string;
    currentTimeframe: Timeframe;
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
    loadHistory: (symbol: string, tf: Timeframe) => Promise<void>;
    downloadData: (symbol: string, tf: Timeframe, options?: { limit?: number; start?: Date }) => Promise<void>;
    clearData: (symbol?: string) => Promise<void>;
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
            const service = metaApiService(META_API_CONFIG.token, META_API_CONFIG.accountId);
            const data = await service.fetchHistory(symbol, tf, { limit: 2000 });
            setState(prev => ({
                ...prev,
                history: data,
                isLoading: false,
            }));
        } catch (error) {
            console.error('Failed to load history:', error);
            setState(prev => ({ ...prev, isLoading: false }));
        }
    }, []);

    const downloadData = useCallback(async (symbol: string, tf: Timeframe, options?: { limit?: number; start?: Date }) => {
        try {
            const service = metaApiService(META_API_CONFIG.token, META_API_CONFIG.accountId);
            await service.fetchHistory(symbol, tf, options || { limit: 2000 });
        } catch (error) {
            console.error(`Failed to download data for ${symbol} ${tf}:`, error);
            throw error;
        }
    }, []);

    const clearData = useCallback(async (symbol?: string) => {
        await db.clearCache(symbol);
        if (!symbol || symbol === state.currentSymbol) {
            setState(prev => ({
                ...prev,
                history: [],
            }));
        }
    }, [state.currentSymbol]);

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
            return { ...prev, currentTimeframe };
        });
        loadHistory(state.currentSymbol, currentTimeframe);
    }, [loadHistory, state.currentSymbol]);

    // Initial load
    useEffect(() => {
        const init = async () => {
            await loadAssets();
            loadHistory(state.currentSymbol, state.currentTimeframe);
        };
        init();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const value = React.useMemo(() => ({
        state,
        setSymbol,
        setTimeframe,
        loadHistory,
        downloadData,
        clearData,
        loadAssets,
    }), [state, setSymbol, setTimeframe, loadHistory, downloadData, clearData, loadAssets]);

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
