import React, { ReactNode } from 'react';
import Layout from './Layout';
import Sidebar from './Sidebar';
import { Navigation } from './ui/Navigation';

interface LayoutCompositionProps {
    isMobile: boolean;
    activeTab: 'chart' | 'trade' | 'stats' | 'data';
    setActiveTab: (tab: 'chart' | 'trade' | 'stats' | 'data') => void;
    currentAsset: {
        id: string;
        name: string;
        symbol: string;
        price: number;
        change: number;
    };
    children: ReactNode;
}

export const LayoutComposition: React.FC<LayoutCompositionProps> = ({
    isMobile,
    activeTab,
    setActiveTab,
    currentAsset,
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
                    currentAsset={currentAsset}
                />
            }
        >
            {children}
        </Layout>
    );
};
