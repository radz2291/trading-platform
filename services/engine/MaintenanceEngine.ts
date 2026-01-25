import { AraDatabase } from '../DatabaseService';
import { SyncManager } from '../SyncManager';

/**
 * MaintenanceEngine encapsulates data lifecycle operations like purging,
 * cache clearing, and storage health checks.
 */
export class MaintenanceEngine {
    private db: AraDatabase;
    private syncManager: SyncManager;

    constructor(db: AraDatabase, syncManager: SyncManager) {
        this.db = db;
        this.syncManager = syncManager;
    }

    async clearSymbolCache(symbol: string): Promise<void> {
        await this.db.clearCache(symbol);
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
