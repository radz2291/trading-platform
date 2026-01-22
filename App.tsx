import React, { useState, useMemo } from 'react';
import TradingViewChart from './components/TradingViewChart';
import { ReplayToolbar } from './components/ReplayToolbar';
import DrawingToolbar from './components/DrawingToolbar';
import { ChartWorkspace } from './components/ChartWorkspace';
import { ChartWidget } from './components/ChartWidget';
import { OverlayProvider } from './context/OverlayContext';
import { OverlayContainer } from './components/OverlayContainer';
import { CombinedProvider, useData, useUI, useReplay } from './context';
import { useResponsive } from './hooks/useResponsive';
import { LayoutComposition } from './components/LayoutComposition';
import { GlobalMenuManager } from './components/GlobalMenuManager';

const AppContent: React.FC = () => {
  const { state: dataState } = useData();
  const { state: uiState, setDrawingTool } = useUI();
  const { state: replayState } = useReplay();

  const [activeTab, setActiveTab] = useState<'chart' | 'trade' | 'stats' | 'data'>('chart');
  const [isDrawingToolbarVisible, setIsDrawingToolbarVisible] = useState(false);
  const { isMobile } = useResponsive();

  const currentAsset = useMemo(() => {
    const found = dataState.availableAssets.find(a => a.id === dataState.currentSymbol);
    if (found) return found;

    if (dataState.availableAssets.length > 0) return dataState.availableAssets[0];

    return {
      id: dataState.currentSymbol,
      name: dataState.currentSymbol,
      symbol: dataState.currentSymbol,
      price: 0,
      change: 0
    };
  }, [dataState.currentSymbol, dataState.availableAssets]);

  return (
    <LayoutComposition
      isMobile={isMobile}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      currentAsset={currentAsset}
    >
      <main className="flex-1 flex flex-col relative min-h-0">
        <GlobalMenuManager
          currentAsset={currentAsset}
          isDrawingToolbarVisible={isDrawingToolbarVisible}
          setIsDrawingToolbarVisible={setIsDrawingToolbarVisible}
        />

        <div className="flex-1 min-h-0 relative h-full">
          <OverlayProvider>
            <ChartWorkspace overlays={<OverlayContainer />}>
              <TradingViewChart
                data={dataState.history}
                visibleData={replayState.visibleData}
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
    </LayoutComposition>
  );
};

const App: React.FC = () => (
  <CombinedProvider>
    <AppContent />
  </CombinedProvider>
);

export default App;
