
import React, { createContext, useContext, useState, useMemo, ReactNode } from 'react';
import { AppState, Timeframe, IndicatorType, Candle } from '../types';

export const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d'];

interface PlatformContextType {
  state: AppState & { history: Candle[]; isLoading: boolean };
  setSymbol: (symbol: string) => void;
  setTimeframe: (tf: Timeframe) => void;
  toggleReplay: () => void;
  toggleIndicator: (id: IndicatorType) => void;
  setPlayPause: (isPlaying: boolean) => void;
  stepReplay: () => void;
  setDrawingTool: (tool: any) => void;
  loadHistory: (symbol: string, tf: Timeframe) => Promise<void>;
  downloadData: (symbol: string, tf: Timeframe, options?: { limit?: number; start?: Date }) => Promise<void>;
  clearData: (symbol?: string) => Promise<void>;
  addToWatchlist: (symbolId: string) => void;
  removeFromWatchlist: (symbolId: string) => void;
}

const PlatformContext = createContext<PlatformContextType | undefined>(undefined);

import { metaApiService } from '../services/MetaApiService';
import { META_API_CONFIG } from '../config';
import { WatchlistSyncService } from '../services/WatchlistSyncService';
import { db } from '../services/DatabaseService';

export const PlatformProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState & { history: Candle[]; isLoading: boolean }>({
    currentSymbol: 'EURUSD',
    currentTimeframe: '1h',
    isReplayMode: false,
    replayIndex: 0,
    replaySpeed: 1,
    isPlaying: false,
    paperBalance: 52450.25,
    activeTrades: [],
    tradeHistory: [],
    activeIndicators: [],
    activeDrawingTool: 'cursor',
    history: [],
    isLoading: false,
    availableAssets: [],
    isAssetsLoading: true,
    watchlist: ['EURUSD'], // Default watchlist
    syncProgress: 0,
  });

  const timerRef = React.useRef<NodeJS.Timeout | null>(null);
  const syncServiceRef = React.useRef<WatchlistSyncService | null>(null);

  const loadHistory = async (symbol: string, tf: Timeframe) => {
    setState(prev => ({ ...prev, isLoading: true }));
    try {
      const service = metaApiService(META_API_CONFIG.token, META_API_CONFIG.accountId);
      const data = await service.fetchHistory(symbol, tf, { limit: 2000 });
      setState(prev => ({
        ...prev,
        history: data,
        isLoading: false,
        replayIndex: Math.max(0, data.length - 100)
      }));
    } catch (error) {
      console.error('Failed to load history:', error);
      setState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const downloadData = async (symbol: string, tf: Timeframe, options?: { limit?: number; start?: Date }) => {
    try {
      const service = metaApiService(META_API_CONFIG.token, META_API_CONFIG.accountId);
      await service.fetchHistory(symbol, tf, options || { limit: 2000 });
    } catch (error) {
      console.error(`Failed to download data for ${symbol} ${tf}:`, error);
      throw error;
    }
  };

  const clearData = async (symbol?: string) => {
    await db.clearCache(symbol);
    // If we cleared the current symbol, reset the graph to empty instead of auto-refetching
    // This allows the user to see that the data is genuinely gone.
    if (!symbol || symbol === state.currentSymbol) {
      setState(prev => ({
        ...prev,
        history: [],
        replayIndex: 0
      }));
    }
  };

  const loadAssets = async () => {
    setState(prev => ({ ...prev, isAssetsLoading: true }));
    try {
      const service = metaApiService(META_API_CONFIG.token, META_API_CONFIG.accountId);
      const symbols = await service.getSymbols();

      // Map symbols to Asset structure. For now, we use placeholder price/change.
      // In a real app, we'd fetch these from streaming quotes.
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
  };

  const setSymbol = (currentSymbol: string) => {
    setState(prev => ({ ...prev, currentSymbol }));
    loadHistory(currentSymbol, state.currentTimeframe);
  };

  const setTimeframe = (currentTimeframe: Timeframe) => {
    setState(prev => ({ ...prev, currentTimeframe }));
    loadHistory(state.currentSymbol, currentTimeframe);
  };

  const toggleReplay = () => setState(prev => ({
    ...prev,
    isReplayMode: !prev.isReplayMode,
    isPlaying: false,
    replayIndex: prev.isReplayMode ? 0 : Math.max(0, prev.history.length - 100)
  }));

  const toggleIndicator = (id: IndicatorType) => setState(prev => ({
    ...prev,
    activeIndicators: prev.activeIndicators.includes(id)
      ? prev.activeIndicators.filter(i => i !== id)
      : [...prev.activeIndicators, id]
  }));

  const setPlayPause = (isPlaying: boolean) => setState(prev => ({ ...prev, isPlaying }));

  const stepReplay = () => setState(prev => {
    if (prev.replayIndex < prev.history.length) {
      return { ...prev, replayIndex: prev.replayIndex + 1 };
    }
    return { ...prev, isPlaying: false };
  });

  const setDrawingTool = (activeDrawingTool: any) => setState(prev => ({ ...prev, activeDrawingTool }));

  const addToWatchlist = (symbolId: string) => {
    if (!state.watchlist.includes(symbolId)) {
      const newWatchlist = [...state.watchlist, symbolId];
      setState(prev => ({ ...prev, watchlist: newWatchlist }));
      syncServiceRef.current?.updateWatchlist(newWatchlist);
    }
  };

  const removeFromWatchlist = (symbolId: string) => {
    const newWatchlist = state.watchlist.filter(id => id !== symbolId);
    setState(prev => ({ ...prev, watchlist: newWatchlist }));
    syncServiceRef.current?.updateWatchlist(newWatchlist);
  };

  // Playback Effect
  React.useEffect(() => {
    if (state.isPlaying && state.isReplayMode) {
      const interval = 1000 / state.replaySpeed;
      timerRef.current = setInterval(() => {
        stepReplay();
      }, interval);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [state.isPlaying, state.isReplayMode, state.replaySpeed]);

  // Initial Load & Background Sync
  React.useEffect(() => {
    const init = async () => {
      const assets = await loadAssets();
      const service = metaApiService(META_API_CONFIG.token, META_API_CONFIG.accountId);

      // Load default symbol
      loadHistory(state.currentSymbol, state.currentTimeframe);

      // Initialize Watchlist Sync
      syncServiceRef.current = new WatchlistSyncService(
        service,
        state.watchlist,
        ['1h', '15m'], // Optimized default set
        (progress) => setState(prev => ({ ...prev, syncProgress: progress }))
      );

      if (assets.length > 0) {
        syncServiceRef.current.startSync();
      }
    };

    init();
    // Cleanup sync on unmount
    return () => {
      // syncServiceRef.current?.stopSync(); // If we add stop method later
    };
  }, []); // Run once on mount

  const value = useMemo(() => ({
    state,
    setSymbol,
    setTimeframe,
    toggleReplay,
    toggleIndicator,
    setPlayPause,
    stepReplay,
    setDrawingTool,
    loadHistory,
    downloadData,
    clearData,
    addToWatchlist,
    removeFromWatchlist
  }), [state, setSymbol, setTimeframe, toggleReplay, toggleIndicator, setPlayPause, stepReplay, setDrawingTool, loadHistory, addToWatchlist, removeFromWatchlist]);

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
};

export const usePlatform = () => {
  const context = useContext(PlatformContext);
  if (!context) throw new Error('usePlatform must be used within a PlatformProvider');
  return context;
};
