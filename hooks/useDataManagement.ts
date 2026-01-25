import { useState, useCallback } from 'react';
import { useData, useEngine } from '../context';
import { Timeframe } from '../types';

export const useDataManagement = () => {
    const { core } = useEngine();
    const { downloadData } = useData();
    const [loadingTfs, setLoadingTfs] = useState<Record<string, boolean>>({});
    const [isPurging, setIsPurging] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
    const [confirmClearAll, setConfirmClearAll] = useState(false);

    const handleManualSync = useCallback(async (
        symbolId: string,
        tf: Timeframe,
        syncOptions: { limit?: number; start?: Date },
        onSuccess?: () => Promise<void>
    ) => {
        setLoadingTfs(prev => ({ ...prev, [`${symbolId}-${tf}`]: true }));
        try {
            await downloadData(symbolId, tf, syncOptions);
            if (onSuccess) await onSuccess();
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingTfs(prev => ({ ...prev, [`${symbolId}-${tf}`]: false }));
        }
    }, [downloadData]);

    const handleClearCache = useCallback(async (symbolId: string, onSuccess?: () => Promise<void>) => {
        if (confirmDelete === symbolId) {
            await core.maintenance.clearSymbolCache(symbolId);
            if (onSuccess) await onSuccess();
            setConfirmDelete(null);
        } else {
            setConfirmDelete(symbolId);
            setTimeout(() => setConfirmDelete(null), 3000);
        }
    }, [core.maintenance, confirmDelete]);

    const handlePurgeArchived = useCallback(async (watchlist: string[]) => {
        setIsPurging(true);
        try {
            await core.maintenance.purgeInactiveData(watchlist);
        } finally {
            setIsPurging(false);
        }
    }, [core.maintenance]);

    const handleClearAllCache = useCallback(async () => {
        if (confirmClearAll) {
            await core.maintenance.clearAllCache();
            setConfirmClearAll(false);
        } else {
            setConfirmClearAll(true);
            setTimeout(() => setConfirmClearAll(false), 3000);
        }
    }, [core.maintenance, confirmClearAll]);

    return {
        loadingTfs,
        isPurging,
        confirmDelete,
        confirmClearAll,
        handleManualSync,
        handleClearCache,
        handlePurgeArchived,
        handleClearAllCache
    };
};
