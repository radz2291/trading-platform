
import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from 'react';
import { Account } from '../types';
import { useEngine } from './EngineContext';

interface AccountContextType {
    currentAccount: Account | null;
    accounts: Account[];
    isLoading: boolean;
    createAccount: (name: string, initialBalance: number) => Promise<void>;
    loadAccount: (id: number) => Promise<void>;
    updateAccountName: (id: number, name: string) => Promise<void>;
    deleteAccount: (id: number) => Promise<void>;
    saveSession: () => Promise<void>;
}

const AccountContext = createContext<AccountContextType | undefined>(undefined);

export const AccountProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { core } = useEngine();
    const [currentAccount, setCurrentAccount] = useState<Account | null>(null);
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Auto-save ref to avoid closure staleness if we used interval directly
    const accountRef = useRef<Account | null>(null);
    accountRef.current = currentAccount;

    // Load list on mount
    useEffect(() => {
        refreshAccounts(true);
    }, [core]);

    const refreshAccounts = async (autoInit: boolean = false) => {
        const list = await core.db.getAllAccounts();
        const sorted = list.sort((a, b) => a.name.localeCompare(b.name));
        setAccounts(sorted);

        // Auto-initialize if no account active AND requested
        if (autoInit && !accountRef.current && list.length > 0) {
            // Load the most recently used (first in list due to sort in DB service)
            loadAccount(list[0].id!);
        } else if (autoInit && list.length === 0) {
            // Create default guest account
            await createAccount('Default Session', 100000);
        }
    };

    const createAccount = useCallback(async (name: string, initialBalance: number) => {
        setIsLoading(true);
        try {
            // 0. Save current session before switching to new one
            if (accountRef.current) {
                await saveSessionInternal();
            }

            // 1. Create default state
            // We use the engine's current state as a template or create a fresh one?
            // "Create New" implies fresh state.
            const freshState = {
                currentLogicTime: Date.now() - 1000 * 60 * 60 * 24 * 30, // Start 30 days ago by default? Or just use Engine default? 
                // Better: Let the Engine handle "Reset" if we had a reset method.
                // For now, let's construct a "Fresh" state manually.
                balance: initialBalance,
                equity: initialBalance,
                initialBalance: initialBalance,
                positions: [],

                history: [],
                pendingOrders: [],
                watchlist: ['BTCUSDT', 'ETHUSDT', 'EURUSD'] // Defaults
            };

            const newAccount: Account = {
                name,
                data: freshState,
                updatedAt: Date.now()
            };

            const id = await core.db.saveAccount(newAccount);
            newAccount.id = id;

            // 2. Load it immediately
            await core.restoreState(freshState);
            setCurrentAccount(newAccount);
            await refreshAccounts();
        } catch (error) {
            console.error('Failed to create account:', error);
        } finally {
            setIsLoading(false);
        }
    }, [core]);

    const loadAccount = useCallback(async (id: number) => {
        setIsLoading(true);
        try {
            // Save current session progress before switching to a new one
            if (accountRef.current) {
                await saveSessionInternal();
            }

            const account = await core.db.getAccount(id);
            if (!account) throw new Error('Account not found');

            await core.restoreState(account.data);
            setCurrentAccount(account);
        } catch (error) {
            console.error('Failed to load account:', error);
        } finally {
            setIsLoading(false);
        }
    }, [core]);

    const saveSessionInternal = async () => {
        if (!accountRef.current || !accountRef.current.id) return;

        try {
            const currentState = core.getSerializedState();
            const updatedAccount: Account = {
                ...accountRef.current,
                data: currentState,
                updatedAt: Date.now()
            };

            await core.db.saveAccount(updatedAccount);
            // Don't trigger re-render of currentAccount if only data changed deeply
            // or maybe we should to update 'updatedAt' UI?
            // For performance, maybe skip setCurrentAccount here or throttle it.
            // But we def need to update the list.
            await refreshAccounts(); // Refresh list to show updated time
        } catch (err) {
            console.error('Auto-save failed:', err);
        }
    };

    // Public wrapper that uses the state
    const saveSession = useCallback(async () => {
        // Update ref first to ensure we verify against latest
        accountRef.current = currentAccount;
        await saveSessionInternal();
    }, [currentAccount, core]);

    const updateAccountName = useCallback(async (id: number, name: string) => {
        await core.db.updateAccountName(id, name);
        if (currentAccount && currentAccount.id === id) {
            setCurrentAccount({ ...currentAccount, name });
        }
        await refreshAccounts();
    }, [core, currentAccount]);

    const deleteAccount = useCallback(async (id: number) => {
        console.log('[AccountContext] Deleting account:', id);
        if (!id) {
            console.error('[AccountContext] Cannot delete account without ID');
            return;
        }
        await core.db.deleteAccount(id);
        if (currentAccount && currentAccount.id === id) {
            setCurrentAccount(null);
            // Optionally reset engine to blank state?
        }
        await refreshAccounts();
    }, [core, currentAccount]);


    // --- Auto-Save Mechanism ---
    useEffect(() => {
        const interval = setInterval(() => {
            if (accountRef.current) {
                saveSessionInternal();
            }
        }, 1000 * 30); // 30 seconds

        return () => clearInterval(interval);
    }, [core]);

    const value = {
        currentAccount,
        accounts,
        isLoading,
        createAccount,
        loadAccount,
        updateAccountName,
        deleteAccount,
        saveSession
    };

    return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
};

export const useAccount = () => {
    const context = useContext(AccountContext);
    if (!context) throw new Error('useAccount must be used within an AccountProvider');
    return context;
};
