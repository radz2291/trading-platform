
import React, { useState, useEffect, useMemo } from 'react';
import { Timeframe } from './types';
import TradingViewChart from './components/TradingViewChart';
import { ReplayToolbar } from './components/ReplayToolbar';
import DrawingToolbar from './components/DrawingToolbar';
import { ChartWorkspace } from './components/ChartWorkspace';
import { ChartWidget } from './components/ChartWidget';
import { OverlayProvider } from './context/OverlayContext';
import { OverlayContainer } from './components/OverlayContainer';
import Layout from './components/Layout';
import Sidebar from './components/Sidebar';
import { SyncManager } from './services/SyncManager';
import { Navigation } from './components/ui/Navigation';
import SyncStatusIndicator from './components/SyncStatusIndicator';
import { CombinedProvider, useData, useUI, useWatchlist, TIMEFRAMES } from './context';
import { useReplay } from './context/ReplayContext';
import { ChartSettingsMenu } from './components/ChartSettingsMenu';

const AppContent: React.FC = () => {
  const { state: dataState, setSymbol, setTimeframe } = useData();
  const { state: uiState, setDrawingTool, toggleReplay } = useUI();
  const { watchlist } = useWatchlist();

  const [activeTab, setActiveTab] = useState<'chart' | 'trade' | 'stats' | 'data'>('chart');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [isDrawingToolbarVisible, setIsDrawingToolbarVisible] = useState(false);
  const [activeMenu, setActiveMenu] = useState<'symbol' | 'indicators' | 'settings' | 'more' | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const handleMediaQueryChange = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsMobile(e.matches);
    };

    handleMediaQueryChange(mediaQuery);
    mediaQuery.addEventListener('change', handleMediaQueryChange);
    return () => mediaQuery.removeEventListener('change', handleMediaQueryChange);
  }, []);


  const currentAsset = useMemo(() => {
    const found = dataState.availableAssets.find(a => a.id === dataState.currentSymbol);
    if (found) return found;

    // Fallback: first available asset, or create placeholder from current symbol
    if (dataState.availableAssets.length > 0) return dataState.availableAssets[0];

    // Ultimate fallback: create placeholder from current state
    return {
      id: dataState.currentSymbol,
      name: dataState.currentSymbol,
      symbol: dataState.currentSymbol,
      price: 0,
      change: 0
    };
  }, [dataState.currentSymbol, dataState.availableAssets]);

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
              <button
                onClick={() => setActiveMenu(activeMenu === 'symbol' ? null : 'symbol')}
                disabled={dataState.isAssetsLoading}
                className="flex items-center gap-2 hover:bg-white/5 px-2 py-1 rounded transition-colors group disabled:opacity-50"
              >
                <div className="flex flex-col items-start leading-none">
                  <span className="text-[14px] font-bold text-white shrink-0">
                    {dataState.isAssetsLoading ? 'Discovering...' : currentAsset.symbol}
                  </span>
                  {!dataState.isAssetsLoading && (
                    <span className="text-[10px] text-white/40 font-medium">Market Active</span>
                  )}
                </div>
                {!dataState.isAssetsLoading && (
                  <svg className={`w-3 h-3 text-white/20 group-hover:text-white/60 transition-transform ${activeMenu === 'symbol' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
                )}
              </button>
              {activeMenu === 'symbol' && (
                <div className="absolute top-11 left-0 w-48 mica border border-white/10 rounded-xl shadow-2xl py-1.5 z-[200] max-h-96 overflow-y-auto no-scrollbar">
                  <div className="px-3 py-1 mb-1 border-b border-white/5">
                    <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Watchlist ({watchlist.length})</span>
                  </div>
                  {dataState.availableAssets
                    .filter(asset => watchlist.includes(asset.id))
                    .length === 0 ? (
                    <div className="px-3 py-4 text-center">
                      <span className="text-[10px] text-white/40 block mb-2">No symbols ready</span>
                      <button
                        onClick={() => { setActiveTab('data'); setActiveMenu(null); }}
                        className="text-[10px] text-[#C1B4FF] hover:text-white border border-[#C1B4FF]/30 rounded px-2 py-1"
                      >
                        Manage Data
                      </button>
                    </div>
                  ) : (
                    dataState.availableAssets
                      .filter(asset => watchlist.includes(asset.id))
                      .map(asset => (
                        <button key={asset.id} onClick={() => { setSymbol(asset.id); setActiveMenu(null); }} className={`w-full px-3 py-2 flex items-center justify-between hover:bg-white/5 ${dataState.currentSymbol === asset.id ? 'bg-[#C1B4FF]/10 text-[#C1B4FF]' : 'text-white/70 hover:text-white'}`}>
                          <span className="text-[11px] font-bold uppercase tracking-tight">{asset.symbol}</span>
                          <span className="text-[10px] text-white/30">{asset.name}</span>
                        </button>
                      ))
                  )}
                </div>
              )}
            </div>
            <div className="h-4 w-[1px] bg-white/10 mx-1 shrink-0" />
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar px-1 h-full">
              {TIMEFRAMES.map(tf => (
                <button key={tf} onClick={() => setTimeframe(tf)} className={railBtnClass(dataState.currentTimeframe === tf)}>{tf}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <SyncStatusIndicator variant="compact" />
            <div className="h-4 w-[1px] bg-white/10 mx-1 shrink-0" />
            <button onClick={() => setIsDrawingToolbarVisible(!isDrawingToolbarVisible)} className={railBtnClass(isDrawingToolbarVisible)}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
              <span className="hidden sm:inline">Tools</span>
            </button>
            <button onClick={() => toggleReplay()} className={railBtnClass(uiState.isReplayMode)}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              <span className="hidden sm:inline">Replay</span>
            </button>
            <div className="relative">
              <button
                onClick={() => setActiveMenu(activeMenu === 'settings' ? null : 'settings')}
                className={railBtnClass(activeMenu === 'settings')}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              </button>
              <ChartSettingsMenu isOpen={activeMenu === 'settings'} onClose={() => setActiveMenu(null)} />
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 relative h-full" onClick={() => setActiveMenu(null)}>
          <OverlayProvider>
            <ChartWorkspace overlays={<OverlayContainer />}>
              <TradingViewChart
                data={dataState.history}
                symbol={dataState.currentSymbol}
                timeframe={dataState.currentTimeframe}
                activeIndicators={uiState.activeIndicators}
              />

              {isDrawingToolbarVisible && (
                <ChartWidget id="drawing-toolbar" initialPos="left-center">
                  <DrawingToolbar activeTool={uiState.activeDrawingTool} onSelectTool={setDrawingTool} />
                </ChartWidget>
              )}

              <ChartWidget id="replay-toolbar" initialPos="top-center">
                <ReplayToolbar />
              </ChartWidget>
            </ChartWorkspace>
          </OverlayProvider>
        </div>
      </main>
    </Layout>
  );
};

const App: React.FC = () => (
  <CombinedProvider>
    <AppContent />
  </CombinedProvider>
);

export default App;

