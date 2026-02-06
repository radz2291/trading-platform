import React, { ReactNode } from 'react';
import Layout from './Layout';
import Sidebar from './Sidebar';
import { Navigation } from './ui/Navigation';
import { TradeHistoryPanel } from './Trade/TradeHistoryPanel';

interface LayoutCompositionProps {
    isMobile: boolean;
    activeTab: 'chart' | 'trade' | 'history' | 'data' | 'indicators';
    setActiveTab: (tab: 'chart' | 'trade' | 'history' | 'data' | 'indicators') => void;
    children: ReactNode;
}

export const LayoutComposition: React.FC<LayoutCompositionProps> = ({
    isMobile,
    activeTab,
    setActiveTab,
    children
}) => {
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
                />
            }
        >
            {children}
        </Layout>
    );
};
