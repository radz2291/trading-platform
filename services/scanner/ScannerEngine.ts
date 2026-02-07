import { calculateRSI, calculateSMA, calculateEMA } from '../../indicators/lib';
import { ScannerRegistry } from './ScannerRegistry';
import { ScannerResult, ScannerContext, ScannerPlugin } from '../../types/Scanner';
import { TradingEngineCore } from '../engine/TradingEngineCore';

type Listener = (result: ScannerResult) => void;

export class ScannerEngineService {
    private listeners: Listener[] = [];
    private core: TradingEngineCore | null = null;
    private unsubscribeCore: (() => void) | null = null;
    private isRunning: boolean = false;

    // Injection for math/utils
    private utils = {
        sma: calculateSMA,
        ema: calculateEMA,
        rsi: calculateRSI
    };

    constructor() {
        console.log('[ScannerEngine] Initialized');
    }

    public setCore(core: TradingEngineCore) {
        this.core = core;
        console.log('[ScannerEngine] Core Injected');
        // Trigger one immediate scan if already running and we have core
        if (this.isRunning) {
            const state = core.getState();
            this.runScanCycle(state.watchlist, state.currentTime);
        }
    }

    public subscribe(listener: Listener): () => void {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    private emit(result: ScannerResult) {
        this.listeners.forEach(l => l(result));
    }

    public async start() {
        if (this.isRunning) return;
        this.isRunning = true;
        console.log('[ScannerEngine] Starting Live Scan');

        // Ensure plugins are loaded before first cycle
        await ScannerRegistry.waitForReady();
        console.log(`[ScannerEngine] Registry ready with ${ScannerRegistry.getPlugins().length} plugins`);

        if (this.core) {
            // Subscribe to engine pulses
            this.unsubscribeCore = this.core.subscribe((state) => {
                if (!this.isRunning) return;
                this.runScanCycle(state.watchlist, state.currentTime);
            });

            // Critical: One immediate scan with current state for instant feedback
            const state = this.core.getState();
            console.log(`[ScannerEngine] Triggering immediate scan for watchlist: ${state.watchlist.join(', ')}`);
            this.runScanCycle(state.watchlist, state.currentTime);
        } else {
            console.warn('[ScannerEngine] Start called but no Core injected yet.');
        }
    }

    private runScanCycle(watchlist: string[], currentTime: number) {
        if (!this.core) return;

        const plugins = ScannerRegistry.getPlugins();
        if (plugins.length === 0) {
            console.warn('[ScannerEngine] No scanner plugins discovered yet.');
            return;
        }

        if (watchlist.length === 0) {
            console.log('[ScannerEngine] Watchlist is empty. Scan skipped.');
            return;
        }

        // Standard timeframes to scan if plugin doesn't specify
        const DEFAULT_SCAN_TFS = ['1m', '5m', '15m', '1h'] as const;

        watchlist.forEach(symbol => {
            plugins.forEach(plugin => {
                const tfsToScan = plugin.metadata.timeframes || DEFAULT_SCAN_TFS;

                tfsToScan.forEach(tf => {
                    const candles = this.core!.getVisibleData(symbol, tf as any, currentTime);

                    if (candles.length < 2) return; // Need at least some data

                    const context: ScannerContext = {
                        symbol,
                        timeframe: tf as any,
                        candles,
                        utils: this.utils
                    };

                    try {
                        const output = plugin.calculate(context);

                        const resultValue = typeof output === 'string' ? 0 : output.value;
                        const resultSignal = typeof output === 'string' ? output : output.signal;

                        this.emit({
                            symbol,
                            timeframe: tf as any,
                            value: parseFloat(resultValue.toFixed(2)),
                            signal: resultSignal,
                            timestamp: currentTime
                        });
                    } catch (e) {
                        console.error(`[ScannerEngine] Plugin ${plugin.metadata.id} failed for ${symbol} @ ${tf}`, e);
                    }
                });
            });
        });
    }

    public stop() {
        this.isRunning = false;
        if (this.unsubscribeCore) {
            this.unsubscribeCore();
            this.unsubscribeCore = null;
        }
        console.log('[ScannerEngine] Stopped');
    }

    // Keep for debugging if needed but deprecated
    public startMockMode() {
        this.start();
    }
}

export const ScannerEngine = new ScannerEngineService();
