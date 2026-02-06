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

// Lazy load the sidebar
const TradeSidebar = React.lazy(() => import('./components/Trade/TradeSidebar').then(module => ({ default: module.TradeSidebar })));

const AppContent: React.FC = () => {
  const { state: dataState } = useData();
  const { state: uiState, setDrawingTool } = useUI();
  const { state: replayState } = useReplay();

  const [activeTab, setActiveTab] = useState<'chart' | 'trade' | 'history' | 'data' | 'indicators'>('chart');
  const [isDrawingToolbarVisible, setIsDrawingToolbarVisible] = useState(false);
  const { isMobile } = useResponsive();

  return (
    <LayoutComposition
      isMobile={isMobile}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
    >
      <main className="flex-1 flex flex-col relative min-h-0">
        <GlobalMenuManager
          isDrawingToolbarVisible={isDrawingToolbarVisible}
          setIsDrawingToolbarVisible={setIsDrawingToolbarVisible}
        />

        <div className="flex-1 min-h-0 relative h-full flex">
          {/* Chart Area - Grows to fill available space */}
          <div className="flex-1 relative h-full min-w-0">
            <OverlayProvider>
              <ChartWorkspace overlays={<OverlayContainer />}>
                <TradingViewChart
                  symbol={dataState.currentSymbol}
                  timeframe={dataState.currentTimeframe}
                />

                {isDrawingToolbarVisible && (
                  <ChartWidget id="drawing-toolbar" initialPos="left-center">
                    <DrawingToolbar activeTool={uiState.activeDrawingTool} onSelectTool={setDrawingTool} />
                  </ChartWidget>
                )}

                <ChartWidget id="replay-toolbar" initialPos="bottom-center">
                  <ReplayToolbar />
                </ChartWidget>
              </ChartWorkspace>
            </OverlayProvider>
          </div>

          {/* Trade Sidebar - Conditional Render */}
        </div>
      </main>
    </LayoutComposition >
  );
};

const App: React.FC = () => (
  <CombinedProvider>
    <AppContent />
  </CombinedProvider>
);

export default App;
