
import { AraDatabase } from '../DatabaseService';
import { DataInventoryEngine } from './DataInventoryEngine';
import { SyncManager } from '../SyncManager';

export type AssetStats = Record<string, { count: number; start: number; end: number }>;

export class HydrationEngine {
    private db: AraDatabase;
    private dataInventory: DataInventoryEngine;
    private syncManager: SyncManager;

    // In-memory cache for stats
    private statsCache: Map<string, AssetStats> = new Map();
    private hydrationQueue: Set<string> = new Set();
    private isHydrating: boolean = false;
    private globalStats: any | null = null;

    constructor(
        db: AraDatabase,
        dataInventory: DataInventoryEngine,
        syncManager: SyncManager
    ) {
        this.db = db;
        this.dataInventory = dataInventory;
        this.syncManager = syncManager;

        // Listen to Sync Events to invalidate cache
        this.syncManager.onSyncComplete((symbol) => this.refreshStats(symbol));
        this.syncManager.onDataMutation((symbol) => {
            if (symbol) this.refreshStats(symbol);
        });
    }

    /**
     * Called by Core when the engine starts.
     * Starts the low-priority background hydration loop.
     */
    start(): void {
        console.log('[HydrationEngine] Scheduling background hydration (deferred)...');

        // Defer to unblock Main Thread / First Paint
        setTimeout(async () => {
            console.log('[HydrationEngine] Starting hydration...');

            // 1. Load Global Stats & Discovery
            try {
                this.globalStats = await this.db.getGlobalStats();
                // Hydrate items found in DB even if not in watchlist
                const allDbSymbols = this.globalStats?.symbols || [];

                // 2. Initial Schedule (Watchlist + DB Symbols)
                const initialWatchlist = this.dataInventory.getWatchlist();
                const combined = new Set([...initialWatchlist, ...allDbSymbols]);
                this.schedule(Array.from(combined));

            } catch (e) {
                console.error('[HydrationEngine] Failed to load initial global stats', e);
            }

            // 3. Listen for future changes (Dynamic Hydration)
            this.dataInventory.subscribe((state) => {
                this.schedule(state.watchlist);
            });
        }, 2000);
    }

    getCachedGlobalStats(): any | null {
        return this.globalStats;
    }

    /**
     * Schedules a list of symbols for stats hydration.
     */
    schedule(symbols: string[]): void {
        let added = 0;
        for (const s of symbols) {
            if (!this.statsCache.has(s) && !this.hydrationQueue.has(s)) {
                this.hydrationQueue.add(s);
                added++;
            }
        }

        if (added > 0) {
            // console.log(`[HydrationEngine] Scheduled ${added} symbols for stats hydration.`);
            this.processQueue();
        }
    }

    /**
     * Synchronously returns cached stats if available.
     * If not, schedules a fetch and returns null (or previous/partial).
     */
    getStats(symbol: string): AssetStats | null {
        if (this.statsCache.has(symbol)) {
            return this.statsCache.get(symbol)!;
        }

        // If requested and missing, prioritize it? 
        // For now, just schedule it if not scheduled.
        if (!this.hydrationQueue.has(symbol)) {
            this.hydrationQueue.add(symbol);
            this.processQueue();
        }

        return null;
    }

    private async refreshStats(symbol: string): Promise<void> {
        // Force refresh
        const stats = await this.db.getSymbolStats(symbol);
        this.statsCache.set(symbol, stats);
    }

    private async processQueue() {
        if (this.isHydrating) return;
        this.isHydrating = true;

        try {
            // Process in small batches to yield to UI/Main Loop
            while (this.hydrationQueue.size > 0) {
                // Yield to main thread for 10ms
                await new Promise(r => setTimeout(r, 10));

                // Take next item
                const [next] = this.hydrationQueue;
                this.hydrationQueue.delete(next);

                try {
                    await this.refreshStats(next);
                } catch (e) {
                    console.warn(`[HydrationEngine] Failed to hydrate stats for ${next}`, e);
                }
            }
        } finally {
            this.isHydrating = false;
        }
    }
}
