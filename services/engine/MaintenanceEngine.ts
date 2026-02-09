import { AraDatabase } from '../DatabaseService';
import { SyncManager } from '../SyncManager';
import { MarketEngine } from './MarketEngine';

/**
 * MaintenanceEngine encapsulates data lifecycle operations like purging,
 * cache clearing, and storage health checks.
 */
export class MaintenanceEngine {
    private db: AraDatabase;
    private syncManager: SyncManager;
    private marketEngine: MarketEngine;

    constructor(db: AraDatabase, syncManager: SyncManager, marketEngine: MarketEngine) {
        this.db = db;
        this.syncManager = syncManager;
        this.marketEngine = marketEngine;
    }

    async clearSymbolCache(symbol: string): Promise<void> {
        // 1. Clear In-Memory Cache (Immediate Effect)
        this.marketEngine.clearData(symbol);

        // 2. Clear Database Cache
        await this.db.clearCache(symbol);

        // 3. Notify System
        this.syncManager.notifyDataChanged(symbol);
    }

    async purgeInactiveData(activeWatchlist: string[]): Promise<string[]> {
        const purged = await this.db.purgeOrphanedData(activeWatchlist);
        if (purged.length > 0) {
            this.syncManager.notifyDataChanged();
        }
        return purged;
    }

    async clearAllCache(): Promise<void> {
        await this.db.clearCache();
        this.syncManager.notifyDataChanged();
    }

    async getStorageStats() {
        return await this.db.getGlobalStats();
    }
}
