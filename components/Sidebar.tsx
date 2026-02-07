
import React from 'react';
import { SidebarSection } from './ui/DataDisplay';
import { Navigation, TabType } from './ui/Navigation';
// import TradePanel from './TradePanel'; // Replaced
// import StatsWidget from './StatsWidget'; // Removed
import DataReadinessHub from './DataReadinessHub';
import { useData } from '../context';
import { MOCK_TRADING_STATS } from '../config/mocks';
import { TradeHistoryPanel } from './Trade/TradeHistoryPanel';

import { AccountSelector } from './Trade/AccountSelector';

import { IndicatorSidebar } from './Indicator/IndicatorSidebar';
import { ScannerSidebar } from './Scanner/ScannerSidebar';

const TradeExecutionPanel = React.lazy(() => import('./Trade/TradeExecutionPanel').then(module => ({ default: module.TradeExecutionPanel })));

interface SidebarProps {
    activeTab: TabType;
    onTabChange: (tab: TabType) => void;
    isMobile: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, isMobile }) => {
    const { state } = useData();

    const currentAsset = React.useMemo(() => {
        const found = state.availableAssets.find(a => a.id === state.currentSymbol);
        if (found) return found;
        if (state.availableAssets.length > 0) return state.availableAssets[0];
        return { id: state.currentSymbol, name: state.currentSymbol, symbol: state.currentSymbol, price: 0, change: 0 };
    }, [state.currentSymbol, state.availableAssets]);

    // If mobile and on chart, Sidebar is hidden by Layout
    if (isMobile && activeTab === 'chart') return null;

    return (
        <div className="flex flex-col h-full overflow-hidden mica">
            {/* Sidebar Header */}
            <div className="h-12 border-b border-white/5 flex items-center shrink-0 safe-pt">
                <AccountSelector />
            </div>

            {/* Tabbed Content Area */}
            <div className="flex-1 overflow-y-auto pb-6 custom-scrollbar">
                {activeTab === 'trade' || (isMobile === false && activeTab === 'chart') ? (
                    <div className="h-full flex flex-col">
                        <React.Suspense fallback={<div className="p-4">Loading...</div>}>
                            <TradeExecutionPanel />
                        </React.Suspense>
                    </div>
                ) : activeTab === 'history' ? (
                    <SidebarSection title="Trade History" hideBorder>
                        <TradeHistoryPanel />
                    </SidebarSection>
                ) : activeTab === 'data' ? (
                    <DataReadinessHub />
                ) : activeTab === 'indicators' ? (
                    <IndicatorSidebar />
                ) : activeTab === 'scanner' ? (
                    <ScannerSidebar />
                ) : null}
            </div>

            {/* Desktop-only Navigation (inside Sidebar) */}
            {!isMobile && (
                <div className="h-14 border-t border-white/5 mica shrink-0 px-2 mt-auto">
                    <Navigation
                        variant="sidebar"
                        activeTab={activeTab === 'chart' ? 'trade' : activeTab}
                        onTabChange={onTabChange}
                    />
                </div>
            )}
        </div>
    );
};

export default Sidebar;
