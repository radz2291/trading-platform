import React, { ReactNode } from 'react';
import { DataProvider } from './DataContext';
import { UIProvider } from './UIContext';
import { WatchlistProvider } from './WatchlistContext';
import { ReplayProvider } from './ReplayContext';

/**
 * CombinedProvider wraps all context providers in the correct order.
 * This is the single entry point for providing global state to the app.
 */
export const CombinedProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    return (
        <DataProvider>
            <WatchlistProvider>
                <UIProviderWithData>
                    <ReplayProvider>
                        {children}
                    </ReplayProvider>
                </UIProviderWithData>
            </WatchlistProvider>
        </DataProvider>
    );
};

/**
 * UIProvider needs access to history length from DataContext
 * so we create this wrapper that reads from useData
 */
import { useData } from './DataContext';

const UIProviderWithData: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { state } = useData();
    return (
        <UIProvider historyLength={state.history.length}>
            {children}
        </UIProvider>
    );
};

// Re-export all hooks for convenience
export { useData, TIMEFRAMES } from './DataContext';
export { useUI } from './UIContext';
export { useWatchlist } from './WatchlistContext';
export { useReplay } from './ReplayContext';
