import { useEffect, useRef } from 'react';

/**
 * Hook to trigger a callback (e.g. saveSession) on a periodic interval.
 */
export const useAccountPersistence = (saveFn: () => Promise<void>, intervalMs: number) => {
    const saveRef = useRef(saveFn);

    // Update ref if function changes, to avoid stale closures in setInterval
    useEffect(() => {
        saveRef.current = saveFn;
    }, [saveFn]);

    useEffect(() => {
        if (intervalMs <= 0) return;

        const interval = setInterval(() => {
            saveRef.current();
        }, intervalMs);

        return () => clearInterval(interval);
    }, [intervalMs]);
};
