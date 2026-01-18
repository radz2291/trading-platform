/**
 * @deprecated Use SyncManager instead. This service uses blind polling.
 * Will be removed in a future version.
 */
import { MetaApiService } from './MetaApiService';
import { Timeframe } from '../types';

export class BackgroundSyncService {
    private isSyncing = false;
    private service: MetaApiService;
    private symbols: string[];
    private timeframes: Timeframe[];
    private intervalMs: number;

    constructor(
        service: MetaApiService,
        symbols: string[],
        timeframes: Timeframe[] = ['1h', '15m'],
        intervalMs: number = 5000 // 5 seconds between symbols to be safe
    ) {
        this.service = service;
        this.symbols = symbols;
        this.timeframes = timeframes;
        this.intervalMs = intervalMs;
    }

    async startSync() {
        if (this.isSyncing) return;
        this.isSyncing = true;

        console.log(`SyncEngine: Starting background sync for ${this.symbols.length} symbols...`);

        for (const symbol of this.symbols) {
            for (const tf of this.timeframes) {
                try {
                    console.log(`SyncEngine: Pre-fetching ${symbol} (${tf})...`);
                    await this.service.fetchHistory(symbol, tf, { limit: 2000 });

                    // Wait between calls to avoid hitting MetaAPI rate limits
                    await new Promise(resolve => setTimeout(resolve, this.intervalMs));
                } catch (error) {
                    console.error(`SyncEngine: Error syncing ${symbol} (${tf}):`, error);
                }
            }
        }

        console.log('SyncEngine: Initial background sync completed.');
        this.isSyncing = false;
    }

    stopSync() {
        this.isSyncing = false;
    }
}
