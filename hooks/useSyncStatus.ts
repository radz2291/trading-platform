import { useState, useEffect } from 'react';
import { useEngine } from '../context';
import { SyncState } from '../services/SyncManager';

export const useSyncStatus = (): SyncState => {
    const { core } = useEngine();
    const [syncState, setSyncState] = useState<SyncState>(() => core.syncManager.getState());

    useEffect(() => {
        const unsubscribe = core.syncManager.subscribe(setSyncState);
        return () => unsubscribe();
    }, [core.syncManager]);

    return syncState;
};
