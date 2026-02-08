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
    private isProcessing: boolean = false;
    private onProcessingChange: ((isProcessing: boolean) => void) | null = null;
    private lastLiveScan: number = 0;
    private readonly LIVE_SCAN_INTERVAL = 5000; // 5 seconds
    private pendingScanState: { watchlist: string[], currentTime: number, isPlaying: boolean } | null = null;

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
        if (this.core === core) return;
        this.core = core;
        console.log('[ScannerEngine] Core Injected');
        // Trigger one immediate scan if already running and we have core
        if (this.isRunning) {
            const state = core.getState();
            this.runScanCycle(state.watchlist, state.currentTime, state.isPlaying);
        }
    }

    // New method to set active scanners
    public setActiveScanners(scanners: ActiveScanner[]) {
        if (JSON.stringify(this.activeScanners) === JSON.stringify(scanners)) return;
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

    public setProcessingListener(listener: (isProcessing: boolean) => void) {
        this.onProcessingChange = listener;
    }

    public forceScan() {
        if (!this.core) return;
        const state = this.core.getState();
        // Force scan ignores the live throttle but respects the gate
        this.runScanCycle(state.watchlist, state.currentTime, state.isPlaying, true);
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
                this.runScanCycle(state.watchlist, state.currentTime, state.isPlaying);
            });
        } else {
            console.warn('[ScannerEngine] Start called but no Core injected yet.');
        }
    }

    private async runScanCycle(watchlist: string[], currentTime: number, isPlaying: boolean, force: boolean = false) {
        if (!this.core) return;

        if (this.isProcessing) {
            // Buffer the latest state to scan as soon as the current one finishes
            this.pendingScanState = { watchlist, currentTime, isPlaying };
            return;
        }

        // Throttling for Live mode (Non-replay)
        // Optimization: If isPlaying is false, we only throttle if we haven't just transitioned 
        // from a playing state. This ensures a "Final" scan on pause is always immediate.
        if (!isPlaying && !force) {
            const now = Date.now();
            if (now - this.lastLiveScan < this.LIVE_SCAN_INTERVAL) {
                // However, we still want to store it in case it's the absolutely final pulse
                this.pendingScanState = { watchlist, currentTime, isPlaying };
                return;
            }
            this.lastLiveScan = now;
        }

        if (this.activeScanners.length === 0 || watchlist.length === 0) return;

        this.isProcessing = true;
        this.onProcessingChange?.(true);

        try {
            // Execute scanners per instance
            const tasks = this.activeScanners.map(async (active) => {
                const plugin = ScannerRegistry.getPlugin(active.pluginId) as any;
                if (!plugin || typeof plugin.run !== 'function') return;

                try {
                    await plugin.run({
                        instanceId: active.instanceId,
                        settings: active.settings,
                        currentTime,
                        getWatchlist: () => watchlist,
                        getCandles: (s: string, tf: any, c: number) => {
                            if (!watchlist.includes(s)) return [];
                            return this.core!.getVisibleData(s, tf, currentTime).slice(-c);
                        },
                        emit: (results: ScannerResult | ScannerResult[]) => {
                            const emitSingle = (r: ScannerResult) => {
                                if (watchlist.includes(r.symbol)) {
                                    this.emit({ ...r, timestamp: r.timestamp || currentTime });
                                }
                            };

                            if (Array.isArray(results)) {
                                results.forEach(emitSingle);
                            } else {
                                emitSingle(results);
                            }
                        },
                        utils: this.utils
                    });
                } catch (e) {
                    console.error(`[ScannerEngine] Universal Plugin ${plugin.metadata.id} failed`, e);
                }
            });

            await Promise.all(tasks);
        } finally {
            this.isProcessing = false;
            this.onProcessingChange?.(false);

            // Handle pending scan if one arrived while we were busy
            if (this.pendingScanState) {
                const next = this.pendingScanState;
                this.pendingScanState = null;
                // Defer to next tick to avoid deep recursion, 
                // but ensures the final state is ALWAYS captured.
                setTimeout(() => {
                    this.runScanCycle(next.watchlist, next.currentTime, next.isPlaying);
                }, 0);
            }
        }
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
