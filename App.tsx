
import React, { useState, useEffect, useMemo } from 'react';
import { Timeframe } from './types';
import { fetchMarketData } from './services/mockData';
import TradingViewChart from './components/TradingViewChart';
import ReplayControls from './components/ReplayControls';
import DrawingToolbar from './components/DrawingToolbar';
import Layout from './components/Layout';
import Sidebar from './components/Sidebar';
import { Navigation } from './components/ui/Navigation';
import { PlatformProvider, usePlatform } from './context/PlatformContext';

const ASSETS = [
  { id: 'BTCUSDT', name: 'Bitcoin', symbol: 'BTC', price: 65230, change: 1.25 },
  { id: 'ETHUSDT', name: 'Ethereum', symbol: 'ETH', price: 3450, change: -0.84 },
  { id: 'PAXGUSDT', name: 'Gold', symbol: 'XAUUSD', price: 2350.40, change: 0.15 },
  { id: 'XPTUSD', name: 'Platinum', symbol: 'XPTUSD', price: 1802, change: 1.38 },
];

const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d'];

const AppContent: React.FC = () => {
  const { state, setSymbol, setTimeframe, toggleReplay, setPlayPause, stepReplay, setDrawingTool } = usePlatform();
  const [allCandles, setAllCandles] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'chart' | 'trade' | 'stats'>('chart');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [isDrawingToolbarVisible, setIsDrawingToolbarVisible] = useState(false);
  const [activeMenu, setActiveMenu] = useState<'symbol' | 'indicators' | 'more' | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const handleMediaQueryChange = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsMobile(e.matches);
    };

    // Initial check
    handleMediaQueryChange(mediaQuery);

    mediaQuery.addEventListener('change', handleMediaQueryChange);
    return () => mediaQuery.removeEventListener('change', handleMediaQueryChange);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      const data = await fetchMarketData(state.currentSymbol, state.currentTimeframe, 500);
      setAllCandles(data);
    };
    loadData();
  }, [state.currentSymbol, state.currentTimeframe]);

  const currentAsset = ASSETS.find(a => a.id === state.currentSymbol) || ASSETS[2];

  const visibleCandles = useMemo(() => {
    if (!state.isReplayMode) return allCandles;
    return allCandles.slice(0, state.replayIndex);
  }, [allCandles, state.isReplayMode, state.replayIndex]);

  const railBtnClass = (isActive: boolean) =>
    `px-2.5 py-1 rounded text-[12px] font-semibold transition-all shrink-0 flex items-center justify-center gap-1.5 ${isActive ? 'bg-white/10 text-white' : 'text-[#8E8E93] hover:text-white hover:bg-white/5'
    }`;

  const BottomNav = (
    <Navigation
      variant="mobile"
      activeTab={activeTab}
      onTabChange={setActiveTab}
    />
  );

  return (
    <Layout
      isMobile={isMobile}
      activeTab={activeTab}
      bottomNav={BottomNav}
      sidebar={
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          isMobile={isMobile}
          currentAsset={currentAsset}
        />
      }
    >
      <main className="flex-1 flex flex-col relative min-h-0">
        <div className="h-12 border-b border-white/5 flex items-center justify-between px-4 bg-black/40 backdrop-blur-md shrink-0 z-[100] safe-pt">
          <div className="flex items-center gap-4 h-full relative">
            <div className="relative">
              <button onClick={() => setActiveMenu(activeMenu === 'symbol' ? null : 'symbol')} className="flex items-center gap-2 hover:bg-white/5 px-2 py-1 rounded transition-colors group">
                <span className="text-[14px] font-bold text-white shrink-0">{currentAsset.symbol}</span>
                <span className={`text-[11px] font-bold ${currentAsset.change > 0 ? 'text-[#10b981]' : 'text-red-500'} leading-none`}>
                  {currentAsset.change > 0 ? '+' : ''}{currentAsset.change}%
                </span>
                <svg className={`w-3 h-3 text-white/20 group-hover:text-white/60 transition-transform ${activeMenu === 'symbol' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
              </button>
              {activeMenu === 'symbol' && (
                <div className="absolute top-11 left-0 w-32 mica border border-white/10 rounded-xl shadow-2xl py-1.5 z-[200]">
                  {ASSETS.map(asset => (
                    <button key={asset.id} onClick={() => { setSymbol(asset.id); setActiveMenu(null); }} className={`w-full px-4 py-2 flex items-center hover:bg-white/5 ${state.currentSymbol === asset.id ? 'bg-[#C1B4FF]/10 text-[#C1B4FF]' : 'text-white/70 hover:text-white'}`}>
                      <span className="text-[12px] font-bold uppercase tracking-tight">{asset.symbol}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="h-4 w-[1px] bg-white/10 mx-1 shrink-0" />
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar px-1 h-full">
              {TIMEFRAMES.map(tf => (
                <button key={tf} onClick={() => setTimeframe(tf)} className={railBtnClass(state.currentTimeframe === tf)}>{tf}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={() => setIsDrawingToolbarVisible(!isDrawingToolbarVisible)} className={railBtnClass(isDrawingToolbarVisible)}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
              <span className="hidden sm:inline">Tools</span>
            </button>
            <button onClick={() => toggleReplay(allCandles)} className={railBtnClass(state.isReplayMode)}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              <span className="hidden sm:inline">Replay</span>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 relative" onClick={() => setActiveMenu(null)}>
          <TradingViewChart data={visibleCandles} symbol={state.currentSymbol} activeIndicators={state.activeIndicators} />
          {isDrawingToolbarVisible && <DrawingToolbar activeTool={state.activeDrawingTool} onSelectTool={setDrawingTool} />}
          {state.isReplayMode && (
            <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30">
              <ReplayControls isPlaying={state.isPlaying} onPlayPause={() => setPlayPause(!state.isPlaying)} onStep={stepReplay} onStop={() => toggleReplay([])} />
            </div>
          )}
        </div>
      </main>
    </Layout>
  );
};

const App: React.FC = () => (
  <PlatformProvider>
    <AppContent />
  </PlatformProvider>
);

export default App;
