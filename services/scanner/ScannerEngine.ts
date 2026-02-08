import { calculateRSI, calculateSMA, calculateEMA } from '../../indicators/lib';
import { ScannerRegistry } from './ScannerRegistry';
import { ScannerResult, UniversalScannerPlugin, ActiveScanner } from '../../types/Scanner';
import { TradingEngineCore } from '../engine/TradingEngineCore';

type Listener = (result: ScannerResult) => void;

export class ScannerEngineService {
    private listeners: Listener[] = [];
    private core: TradingEngineCore | null = null;
    private unsubscribeCore: (() => void) | null = null;
    private activeScanners: ActiveScanner[] = [];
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

    // New method to set active scanners
    public setActiveScanners(scanners: ActiveScanner[]) {
        this.activeScanners = scanners;
        console.log(`[ScannerEngine] Active scanners updated: ${scanners.length}`);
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
        console.log('[ScannerEngine] Starting Live Scan'); // Preserved original log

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
            console.log(`[ScannerEngine] Triggering immediate scan for watchlist: ${state.watchlist.join(', ')}`); // Preserved original log
            this.runScanCycle(state.watchlist, state.currentTime);
        } else {
            console.warn('[ScannerEngine] Start called but no Core injected yet.');
        }
    }

    private runScanCycle(watchlist: string[], currentTime: number) {
        if (!this.core) return;

        if (this.activeScanners.length === 0) {
            return;
        }

        if (watchlist.length === 0) {
            return;
        }

        // Standard timeframes to scan if plugin doesn't specify
        const DEFAULT_SCAN_TFS = ['1m', '5m', '15m', '1h'] as const;

        // Execute scanners per instance
        this.activeScanners.forEach(async (active) => {
            const plugin = ScannerRegistry.getPlugin(active.pluginId) as any;
            if (!plugin) return;

            // --- SUPPORT FOR UNIVERSAL SCANNER PLUGINS (v2.0) ---
            if (typeof plugin.run === 'function') {
                try {
                    await plugin.run({
                        instanceId: active.instanceId,
                        settings: active.settings,
                        currentTime,
                        getWatchlist: () => watchlist,
                        getCandles: (s: string, tf: any, c: number) => this.core!.getVisibleData(s, tf, currentTime).slice(-c),
                        emit: (results: ScannerResult | ScannerResult[]) => {
                            if (Array.isArray(results)) {
                                results.forEach(r => this.emit({ ...r, timestamp: r.timestamp || currentTime }));
                            } else {
                                this.emit({ ...results, timestamp: results.timestamp || currentTime });
                            }
                        },
                        utils: this.utils
                    });
                } catch (e) {
                    console.error(`[ScannerEngine] Universal Plugin ${plugin.metadata.id} failed`, e);
                }
            }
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
