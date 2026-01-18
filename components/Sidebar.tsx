
import React from 'react';
import { SidebarSection, MetadataItem } from './ui/DataDisplay';
import { Navigation } from './ui/Navigation';
import TradePanel from './TradePanel';
import StatsWidget from './StatsWidget';
import DataReadinessHub from './DataReadinessHub';
import { usePlatform } from '../context/PlatformContext';

interface SidebarProps {
    activeTab: 'chart' | 'trade' | 'stats' | 'data';
    onTabChange: (tab: 'chart' | 'trade' | 'stats' | 'data') => void;
    isMobile: boolean;
    currentAsset: any;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, isMobile, currentAsset }) => {
    const { state } = usePlatform();

    const stats = {
        winRate: 0.685,
        profitFactor: 2.14,
        maxDrawdown: 4.2,
        sharpeRatio: 1.84,
        totalTrades: 142,
        netProfit: 12450.25,
    };

    // If mobile and on chart, Sidebar is hidden by Layout
    if (isMobile && activeTab === 'chart') return null;

    return (
        <div className="flex flex-col h-full overflow-hidden mica">
            {/* Sidebar Header */}
            <div className="h-12 border-b border-white/5 flex items-center justify-between px-5 shrink-0 safe-pt">
                <div className="flex flex-col">
                    <h2 className="text-[13px] font-bold text-white leading-tight">{currentAsset.name}</h2>
                    <span className="text-[10px] font-normal text-white/40 leading-none">Clip ID: {state.currentSymbol}_2025</span>
                </div>
            </div>

            {/* Tabbed Content Area */}
            <div className="flex-1 overflow-y-auto pb-6 custom-scrollbar">
                {activeTab === 'trade' || (isMobile === false && activeTab === 'chart') ? (
                    <SidebarSection title="Order Details">
                        <TradePanel
                            balance={state.paperBalance}
                            currentPrice={currentAsset.price}
                            onTrade={(params) => alert(`${params.type} Order Submitted`)}
                        />
                    </SidebarSection>
                ) : activeTab === 'stats' ? (
                    <SidebarSection title="Performance Data">
                        <StatsWidget stats={stats} />
                    </SidebarSection>
                ) : activeTab === 'data' ? (
                    <DataReadinessHub />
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
