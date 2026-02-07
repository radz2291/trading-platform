
import React, { ReactNode } from 'react';

import { Navigation, TabType } from './ui/Navigation';

interface LayoutProps {
    children: ReactNode;
    sidebar: ReactNode;
    bottomNav?: ReactNode;
    isMobile: boolean;
    activeTab: TabType;
}

const Layout: React.FC<LayoutProps> = ({ children, sidebar, bottomNav, isMobile, activeTab }) => {
    return (
        <div className="flex h-[100dvh] w-full bg-[#000000] text-white overflow-hidden select-none flex-col">
            <div className="flex-1 flex flex-row overflow-hidden relative min-h-0">

                {/* Main Content Area (Chart + Header) */}
                {/* On mobile, we HIDE this entirely if not on chart tab to avoid z-index overlap from header */}
                <div className={`flex-1 flex-col min-h-0 ${isMobile && activeTab !== 'chart' ? 'hidden' : 'flex'}`}>
                    {children}
                </div>

                {/* Sidebar Content Area (Trade/Stats) */}
                {/* Removed transition and transform. On mobile it handles full screen. */}
                <div className={`
          ${isMobile
                        ? `${activeTab === 'chart' ? 'hidden' : 'fixed inset-0 z-[50] flex flex-col bg-black/40 backdrop-blur-2xl'}`
                        : 'w-[360px] border-l border-white/5 flex flex-col h-full shrink-0'
                    }
        `}>
                    {sidebar}
                </div>
            </div>

            {/* Mobile-only Bottom Navigation */}
            {isMobile && bottomNav && (
                <div className="h-16 border-t border-white/10 mica shrink-0 safe-pb px-2 z-[100]">
                    {bottomNav}
                </div>
            )}
        </div>
    );
};

export default Layout;
