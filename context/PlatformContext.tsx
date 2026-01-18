
import React, { createContext, useContext, useState, useMemo, ReactNode } from 'react';
import { AppState, Timeframe, IndicatorType, Candle } from '../types';

interface PlatformContextType {
  state: AppState;
  setSymbol: (symbol: string) => void;
  setTimeframe: (tf: Timeframe) => void;
  toggleReplay: (candles: Candle[]) => void;
  toggleIndicator: (id: IndicatorType) => void;
  setPlayPause: (isPlaying: boolean) => void;
  stepReplay: () => void;
  setDrawingTool: (tool: any) => void;
}

const PlatformContext = createContext<PlatformContextType | undefined>(undefined);

export const PlatformProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>({
    currentSymbol: 'PAXGUSDT',
    currentTimeframe: '1h',
    isReplayMode: false,
    replayIndex: 0,
    replaySpeed: 300,
    isPlaying: false,
    paperBalance: 52450.25,
    activeTrades: [],
    tradeHistory: [],
    activeIndicators: [],
    activeDrawingTool: 'cursor',
  });

  const setSymbol = (currentSymbol: string) => setState(prev => ({ ...prev, currentSymbol }));
  const setTimeframe = (currentTimeframe: Timeframe) => setState(prev => ({ ...prev, currentTimeframe }));
  const toggleReplay = (candles: Candle[]) => setState(prev => ({ 
    ...prev, 
    isReplayMode: !prev.isReplayMode,
    replayIndex: prev.isReplayMode ? 0 : Math.floor(candles.length * 0.7)
  }));
  const toggleIndicator = (id: IndicatorType) => setState(prev => ({
    ...prev,
    activeIndicators: prev.activeIndicators.includes(id) 
      ? prev.activeIndicators.filter(i => i !== id) 
      : [...prev.activeIndicators, id]
  }));
  const setPlayPause = (isPlaying: boolean) => setState(prev => ({ ...prev, isPlaying }));
  const stepReplay = () => setState(prev => ({ ...prev, replayIndex: prev.replayIndex + 1 }));
  const setDrawingTool = (activeDrawingTool: any) => setState(prev => ({ ...prev, activeDrawingTool }));

  const value = useMemo(() => ({
    state,
    setSymbol,
    setTimeframe,
    toggleReplay,
    toggleIndicator,
    setPlayPause,
    stepReplay,
    setDrawingTool,
  }), [state]);

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
};

export const usePlatform = () => {
  const context = useContext(PlatformContext);
  if (!context) throw new Error('usePlatform must be used within a PlatformProvider');
  return context;
};
