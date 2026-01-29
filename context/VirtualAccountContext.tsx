
import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { VirtualAccountManager, AccountProfile } from '../services/engine/VirtualAccountManager';
import { useEngine } from './EngineContext';

// We need a stable instance across the app lifecycle. 
// Ideally this should come from EngineContext, but for now we create a singleton instance if not provided.
const defaultManager = new VirtualAccountManager();

interface VirtualAccountContextType {
    manager: VirtualAccountManager;
    accounts: AccountProfile[];
    activeAccount: AccountProfile | null;
    currentBalance: number;
    currentEquity: number;
    refresh: () => void;
    switchAccount: (id: string) => void;
}

const VirtualAccountContext = createContext<VirtualAccountContextType | undefined>(undefined);

export const VirtualAccountProvider: React.FC<{ children: ReactNode; manager?: VirtualAccountManager }> = ({ children, manager = defaultManager }) => {
    const { core } = useEngine(); // Needs import
    const [accounts, setAccounts] = useState<AccountProfile[]>([]);
    const [activeAccount, setActiveAccount] = useState<AccountProfile | null>(null);
    const [tick, setTick] = useState(0);

    const refresh = () => {
        setAccounts(manager.getAccounts());
        setActiveAccount(manager.getActiveAccount());
        setTick(t => t + 1);
    };

    const switchAccount = (newAccountId: string) => {
        const currentAcct = manager.getActiveAccount();
        if (currentAcct) {
            // 1. Save current engine state to the old account
            const engineState = core.getState().portfolio;
            manager.updatePortfolioState(currentAcct.id, engineState);
        }

        // 2. Switch the active pointer
        manager.switchAccount(newAccountId);

        // 3. Load the new account state into the engine
        const newAcctState = manager.getAccountState(newAccountId);
        if (newAcctState) {
            core.setPortfolioState(newAcctState);
            console.log(`[VirtualAccountContext] Loaded state for account ${newAccountId}`, newAcctState);
        }

        refresh();
    };

    // Initial load
    useEffect(() => {
        refresh();
    }, [manager]);

    // Poll for changes (provisional - ideally event driven)
    useEffect(() => {
        const interval = setInterval(() => {
            refresh();
            // Also sync current engine balance back to active account for UI display
            if (activeAccount) {
                // Optimization: Only do this if we want real-time balance updates in the dropdown selector
                // manager.updatePortfolioState(activeAccount.id, core.getState().portfolio);
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [manager, activeAccount, core]); // Added dependencies

    const value = {
        manager,
        accounts,
        activeAccount,
        currentBalance: activeAccount?.balance || 0,
        currentEquity: activeAccount?.equity || 0,
        refresh,
        switchAccount
    };

    return (
        <VirtualAccountContext.Provider value={value}>
            {children}
        </VirtualAccountContext.Provider>
    );
};

export const useVirtualAccounts = () => {
    const context = useContext(VirtualAccountContext);
    if (!context) throw new Error('useVirtualAccounts must be used within a VirtualAccountProvider');
    return context;
};
