import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ScannerEngine } from '../services/scanner/ScannerEngine';
import { ScannerResult } from '../types/Scanner';
import { useEngine } from './EngineContext';

// Re-export result type
export type { ScannerResult } from '../types/Scanner';

interface ScannerContextType {
    results: ScannerResult[];
    clearResults: () => void;
    startScanner: () => void;
    stopScanner: () => void;
}

const ScannerContext = createContext<ScannerContextType | undefined>(undefined);

export const ScannerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [results, setResults] = useState<ScannerResult[]>([]);
    const { core } = useEngine();

    useEffect(() => {
        // Inject Core dependency
        if (!core) return;

        ScannerEngine.setCore(core);

        // 1. Subscribe to Scanner Results
        const unsubscribeScanner = ScannerEngine.subscribe((result) => {
            setResults(prev => {
                const idx = prev.findIndex(r => r.symbol === result.symbol && r.timeframe === result.timeframe);
                if (idx >= 0) {
                    const newResults = [...prev];
                    newResults[idx] = result;
                    return newResults.sort((a, b) => a.symbol.localeCompare(b.symbol) || b.timeframe.localeCompare(a.timeframe));
                }
                const updated = [...prev, result];
                updated.sort((a, b) => a.symbol.localeCompare(b.symbol) || b.timeframe.localeCompare(a.timeframe));
                return updated.length > 100 ? updated.slice(-100) : updated;
            });
        });

        // 2. Subscribe to Engine Time (Temporal Invalidation)
        // If the engine time jumps backwards (e.g. backtest reset), we must purge "future" results.
        const unsubscribeEngine = core.subscribe((state) => {
            setResults(prev => {
                const filtered = prev.filter(r => r.timestamp <= state.currentTime);
                if (filtered.length !== prev.length) {
                    console.log(`[ScannerContext] Purged ${prev.length - filtered.length} stale future results.`);
                    return filtered;
                }
                return prev;
            });
        });

        // Start live scan by default
        ScannerEngine.start();

        return () => {
            unsubscribeScanner();
            unsubscribeEngine();
            ScannerEngine.stop();
        };
    }, [core]);

    const clearResults = () => setResults([]);
    const startScanner = () => ScannerEngine.start();
    const stopScanner = () => ScannerEngine.stop();

    return (
        <ScannerContext.Provider value={{ results, clearResults, startScanner, stopScanner }}>
            {children}
        </ScannerContext.Provider>
    );
};

export const useScanner = () => {
    const context = useContext(ScannerContext);
    if (!context) throw new Error('useScanner must be used within a ScannerProvider');
    return context;
};
