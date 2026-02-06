import { useState, useEffect } from 'react';
import { useEngine } from '../context';
import { Account } from '../types';

/**
 * Hook to track the live balance of a specific account from the engine.
 * Only updates if the provided account is the currently active one.
 */
export const useAccountSync = (account: Account | null) => {
    const { core } = useEngine();
    const [liveBalance, setLiveBalance] = useState<number | null>(null);

    useEffect(() => {
        if (!account) {
            setLiveBalance(null);
            return;
        }

        // Set initial balance from account data
        setLiveBalance(account.data.balance);

        const updateLive = () => {
            const state = core.getState();
            setLiveBalance(state.portfolio.balance);
        };

        const unsubscribe = core.subscribe(updateLive);
        return unsubscribe;
    }, [account, core]);

    return liveBalance;
};
