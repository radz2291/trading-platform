import React, { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react';
import { ScannerEngine } from '../services/scanner/ScannerEngine';
import { ScannerResult, ActiveScanner } from '../types/Scanner';
import { useEngine } from './EngineContext';

// Re-export types
export type { ScannerResult, ActiveScanner } from '../types/Scanner';

interface ScannerContextType {
    results: ScannerResult[];
    snapshots: Record<string, Record<string, ScannerResult>>;
    activeScanners: ActiveScanner[];
    watchlist: string[];
    isScanning: boolean;
    addScanner: (pluginId: string) => void;
    removeScanner: (instanceId: string) => void;
    updateScannerSettings: (instanceId: string, settings: Partial<Record<string, any>>) => void;
    clearResults: () => void;
    startScanner: () => void;
    stopScanner: () => void;
    forceScan: () => void;
}

const ScannerContext = createContext<ScannerContextType | undefined>(undefined);

export const ScannerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [results, setResults] = useState<ScannerResult[]>([]);
    const [activeScanners, setActiveScanners] = useState<ActiveScanner[]>(() => {
        const saved = localStorage.getItem('ara_active_scanners');
        if (!saved) return [];
        try {
            return JSON.parse(saved);
        } catch (e) {
            console.error('[ScannerContext] Failed to load active scanners', e);
            return [];
        }
    });

    const [snapshots, setSnapshots] = useState<Record<string, Record<string, ScannerResult>>>(() => {
        const saved = localStorage.getItem('ara_scanner_snapshots');
        return saved ? JSON.parse(saved) : {};
    });

    const resultsBuffer = useRef<Map<string, ScannerResult>>(new Map());

    // Flush buffer to state every 200ms (5Hz)
    useEffect(() => {
        const timer = setInterval(() => {
            if (resultsBuffer.current.size === 0) return;

            // 1. Update Snapshot state (for the Grid)
            setSnapshots(prev => {
                const next = { ...prev };
                resultsBuffer.current.forEach(result => {
                    const symbol = result.symbol;
                    const key = `${result.instanceId}-${result.timeframe}`;
                    if (!next[symbol]) next[symbol] = {};
                    next[symbol][key] = result;
                });
                return next;
            });

            // 2. Update Results array (for History) - Capped and Sorted
            setResults(prev => {
                const newResults = [...prev];
                resultsBuffer.current.forEach(result => {
                    const id = `${result.instanceId}-${result.symbol}-${result.timeframe}`;
                    const idx = newResults.findIndex(r => `${r.instanceId}-${r.symbol}-${r.timeframe}` === id);
                    if (idx >= 0) {
                        newResults[idx] = result;
                    } else {
                        newResults.push(result);
                    }
                });

                // Clear buffer after processing
                resultsBuffer.current.clear();

                return newResults
                    .sort((a, b) => b.timestamp - a.timestamp) // Sort by newest first for history
                    .slice(0, 500); // Only keep last 500 records
            });
        }, 200);

        return () => clearInterval(timer);
    }, []);

    // Persistence for Snapshots
    useEffect(() => {
        localStorage.setItem('ara_scanner_snapshots', JSON.stringify(snapshots));
    }, [snapshots]);

    const { core } = useEngine();

    // Sync active scanners with Engines + Persistence
    useEffect(() => {
        localStorage.setItem('ara_active_scanners', JSON.stringify(activeScanners));
        ScannerEngine.setActiveScanners(activeScanners);
    }, [activeScanners]);

    const [watchlist, setWatchlist] = useState<string[]>([]);
    const [isScanning, setIsScanning] = useState(false);

    useEffect(() => {
        if (!core) return;
        ScannerEngine.setCore(core);
        ScannerEngine.setProcessingListener(setIsScanning);

        // Initial watchlist
        setWatchlist(core.getState().watchlist);

        const handleResult = (result: ScannerResult) => {
            const id = `${result.instanceId}-${result.symbol}-${result.timeframe}`;
            resultsBuffer.current.set(id, result);
        };

        const unsubscribeScanner = ScannerEngine.subscribe(handleResult);

        const unsubscribeEngine = core.subscribe((state) => {
            setWatchlist(state.watchlist);
            setResults(prev => {
                const filtered = prev.filter(r => r.timestamp <= state.currentTime);
                return filtered.length !== prev.length ? filtered : prev;
            });
        });

        ScannerEngine.start();

        return () => {
            unsubscribeScanner();
            unsubscribeEngine();
            ScannerEngine.stop();
        };
    }, [core]);

    const addScanner = (pluginId: string) => {
        setActiveScanners(prev => [
            ...prev,
            { instanceId: crypto.randomUUID(), pluginId, settings: {} }
        ]);
    };

    const removeScanner = (instanceId: string) => {
        setActiveScanners(prev => prev.filter(s => s.instanceId !== instanceId));
        setResults(prev => prev.filter(r => r.instanceId !== instanceId));
    };

    const updateScannerSettings = (instanceId: string, settings: Partial<Record<string, any>>) => {
        setActiveScanners(prev => prev.map(s =>
            s.instanceId === instanceId ? { ...s, settings: { ...s.settings, ...settings } } : s
        ));
    };

    const clearResults = () => setResults([]);
    const startScanner = () => ScannerEngine.start();
    const stopScanner = () => ScannerEngine.stop();
    const forceScan = () => ScannerEngine.forceScan();

    const value = {
        results,
        snapshots,
        activeScanners,
        watchlist,
        isScanning,
        addScanner,
        removeScanner,
        updateScannerSettings,
        clearResults,
        startScanner,
        stopScanner,
        forceScan
    };

    return (
        <ScannerContext.Provider value={value}>
            {children}
        </ScannerContext.Provider>
    );
};

export const useScanner = () => {
    const context = useContext(ScannerContext);
    if (!context) throw new Error('useScanner must be used within a ScannerProvider');
    return context;
};
