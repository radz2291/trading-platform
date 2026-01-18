/**
 * @deprecated Use SyncManager instead. This service uses blind polling.
 * Will be removed in a future version.
 */
import { MetaApiService } from './MetaApiService';
import { Timeframe } from '../types';

export class WatchlistSyncService {
    private isSyncing = false;
    private service: MetaApiService;
    private watchlist: string[];
    private timeframes: Timeframe[];
    private onProgress: (progress: number) => void;

    constructor(
        service: MetaApiService,
        initialWatchlist: string[] = [],
        timeframes: Timeframe[] = ['1d', '4h', '1h', '15m'],
        onProgress: (progress: number) => void
    ) {
        this.service = service;
        this.watchlist = initialWatchlist;
        this.timeframes = timeframes;
        this.onProgress = onProgress;
    }

    updateWatchlist(newWatchlist: string[]) {
        this.watchlist = newWatchlist;
        if (!this.isSyncing) {
            this.startSync();
        }
    }

    async startSync() {
        if (this.isSyncing || this.watchlist.length === 0) return;
        this.isSyncing = true;
        console.log(`WatchlistSync: Starting sync for ${this.watchlist.length} symbols...`);

        let totalTasks = this.watchlist.length * this.timeframes.length;
        let completed = 0;

        for (const symbol of this.watchlist) {
            for (const tf of this.timeframes) {
                try {
                    // Check if we already have it in DB (optimized check would go here)
                    // For now, we rely on fetchHistory's internal DB check which is fast
                    await this.service.fetchHistory(symbol, tf, { limit: 1000 });

                    completed++;
                    this.onProgress(Math.round((completed / totalTasks) * 100));

                    // Throttle: 500ms between calls to be gentle
                    await new Promise(resolve => setTimeout(resolve, 500));
                } catch (error) {
                    console.error(`WatchlistSync: Error syncing ${symbol} (${tf}):`, error);
                }
            }
        }

        console.log('WatchlistSync: Cycle completed.');
        this.isSyncing = false;
        this.onProgress(100);
    }
}
