import React, { ReactNode } from 'react';
import { DataProvider } from './DataContext';
import { UIProvider } from './UIContext';
import { WatchlistProvider } from './WatchlistContext';
import { ReplayProvider } from './ReplayContext';
import { VirtualAccountProvider } from './VirtualAccountContext';

import { EngineProvider } from './EngineContext';

/**
 * CombinedProvider wraps all context providers in the correct order.
 * This is the single entry point for providing global state to the app.
 */
export const CombinedProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    return (
        <EngineProvider>
            <DataProvider>
                <WatchlistProvider>
                    <UIProvider>
                        <ReplayProvider>
                            <VirtualAccountProvider>
                                {children}
                            </VirtualAccountProvider>
                        </ReplayProvider>
                    </UIProvider>
                </WatchlistProvider>
            </DataProvider>
        </EngineProvider>
    );
};

/**
 * UIProvider needs access to history length from DataContext
 * so we create this wrapper that reads from useData
 */
import { useData } from './DataContext';

// REMOVED: UIProviderWithData. UIProvider now handles its own data dependencies via hooks.
// export const CombinedProvider ... updated below

// Re-export all hooks for convenience
export { useData, TIMEFRAMES } from './DataContext';
export { useUI } from './UIContext';
export { useWatchlist } from './WatchlistContext';
export { useReplay } from './ReplayContext';
export { useEngine } from './EngineContext';
export { useVirtualAccounts } from './VirtualAccountContext';
