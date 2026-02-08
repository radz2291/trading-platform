import Dexie, { Table } from 'dexie';
import { Candle, Account } from '../types';

export interface CachedCandle {
    id?: number;
    symbol: string;
    timeframe: string;
    time: number; // Unix timestamp
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}

export interface GlobalStorageStats {
    totalCandles: number;
    uniqueSymbols: number;
    symbols: string[];
    estimatedSizeBytes: number;
}

export class AraDatabase extends Dexie {
    candles!: Table<CachedCandle>;
    accounts!: Table<Account>;

    constructor() {
        super('AraDatabase');
        // IMPORTANT: Version must match or exceed the existing browser DB version
        // Previous versions (1, 2) are kept for schema upgrade path
        this.version(1).stores({
            candles: '++id, [symbol+timeframe], time'
        });
        this.version(2).stores({
            candles: '++id, symbol, [symbol+timeframe], time'
        });
        // v20 matches current browser state
        this.version(20).stores({
            candles: '++id, symbol, [symbol+timeframe], time'
        });
        // v22 adds composite index for performant history queries with limits
        this.version(22).stores({
            candles: '++id, symbol, [symbol+timeframe], [symbol+timeframe+time], time',
            accounts: '++id, name, updatedAt'
        });

        // v23: Revert breaking PK change to restore app functionality
        // We will handle deduplication in logic instead of schema constraints for now.
        this.version(23).stores({
            candles: '++id, symbol, [symbol+timeframe], [symbol+timeframe+time], time',
            accounts: '++id, name, updatedAt'
        });
    }

    // --- Account Management ---

    async saveAccount(account: Account): Promise<number> {
        // Update timestamp
        account.updatedAt = Date.now();
        // Upsert (add if no ID, update if ID exists)
        return await this.accounts.put(account);
    }

    async getAccount(id: number): Promise<Account | undefined> {
        return await this.accounts.get(id);
    }

    async getAllAccounts(): Promise<Account[]> {
        // Sort by most recently updated
        return await this.accounts.orderBy('updatedAt').reverse().toArray();
    }

    async deleteAccount(id: number): Promise<void> {
        await this.accounts.delete(id);
    }

    async updateAccountName(id: number, name: string): Promise<void> {
        await this.accounts.update(id, { name, updatedAt: Date.now() });
    }

    // --- Candle Management ---

    async saveCandles(symbol: string, timeframe: string, candles: Candle[]) {
        const cachedCandles: CachedCandle[] = candles.map(c => ({
            symbol,
            timeframe,
            ...c,
            volume: c.volume || 0
        }));

        // We use put (upsert) to avoid duplicates if fetching overlapping ranges
        // Note: For massive scale, we might want to use bulkPut
        await this.candles.bulkPut(cachedCandles);
    }

    async getCandles(symbol: string, timeframe: string, limit?: number): Promise<Candle[]> {
        // Optimized Index-based query
        // We use [symbol+timeframe+time] to get sorted data directly from the DB.
        // Dexie's 'between' with partial keys allows us to scope to the symbol+tf and then reverse/limit.
        const collection = this.candles
            .where('[symbol+timeframe+time]')
            .between([symbol, timeframe, Dexie.minKey], [symbol, timeframe, Dexie.maxKey])
            .reverse();

        const results = limit && limit > 0
            ? await collection.limit(limit).toArray()
            : await collection.toArray();

        // Already sorted by time descending due to index + reverse.
        // We still need to sort ascending for Lightweight Charts, but it's now on a small subset (limit).
        return results.reverse().map(c => ({
            time: c.time,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
            volume: c.volume
        }));
    }

    /**
     * Clears cached candles for a specific symbol, or entire DB if no symbol provided.
     * Uses indexed lookup for performance (not .filter())
     */
    async clearCache(symbol?: string): Promise<number> {
        try {
            let deletedCount = 0;
            if (symbol) {
                // Use indexed query - much faster than .filter() on large datasets
                console.log(`[DatabaseService] Clearing cache for symbol: ${symbol}`);
                deletedCount = await this.candles.where('symbol').equals(symbol).delete();
            } else {
                // Clear all
                console.log('[DatabaseService] Clearing entire cache...');
                const count = await this.candles.count();
                await this.candles.clear();
                deletedCount = count;
            }
            console.log(`[DatabaseService] Deleted ${deletedCount} records`);
            return deletedCount;
        } catch (error) {
            console.error('[DatabaseService] clearCache error:', error);
            throw error;
        }
    }

    // Keep for backward compatibility if needed, or deprecate
    async clearSymbol(symbol: string) {
        await this.clearCache(symbol);
    }

    async getSymbolStats(symbol: string): Promise<Record<string, { count: number; start: number; end: number }>> {
        const timeframes = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w', '1mn'];
        const stats: Record<string, { count: number; start: number; end: number }> = {};

        for (const tf of timeframes) {
            const collection = this.candles.where('[symbol+timeframe]').equals([symbol, tf]);
            const count = await collection.count();

            if (count > 0) {
                const first = await collection.first();
                const last = await collection.last();
                if (first && last) {
                    stats[tf] = {
                        count,
                        start: first.time,
                        end: last.time
                    };
                }
            }
        }
        return stats;
    }

    /**
     * Returns global storage statistics - real audit of all data in the database.
     */
    async getGlobalStats(): Promise<GlobalStorageStats> {
        const totalCandles = await this.candles.count();
        const symbols = await this.getAllSymbols();

        // Estimate ~100 bytes per candle (8 numbers + symbol/tf strings)
        const estimatedSizeBytes = totalCandles * 100;

        return {
            totalCandles,
            uniqueSymbols: symbols.length,
            symbols,
            estimatedSizeBytes
        };
    }

    /**
     * Returns all unique symbols that have data in the database.
     * Useful for detecting "orphaned" data (symbols not in watchlist).
     */
    async getAllSymbols(): Promise<string[]> {
        const allRecords = await this.candles.orderBy('symbol').uniqueKeys();
        return allRecords as string[];
    }

    /**
     * Purges data for symbols that are not in the provided watchlist.
     * Returns the list of symbols that were purged.
     */
    async purgeOrphanedData(watchlist: string[]): Promise<string[]> {
        const allSymbols = await this.getAllSymbols();
        const orphaned = allSymbols.filter(s => !watchlist.includes(s));

        for (const symbol of orphaned) {
            await this.clearCache(symbol);
        }

        return orphaned;
    }
    async exportAllData(): Promise<Record<string, Record<string, Candle[]>>> {
        const allCandles = await this.candles.toArray();
        const exportData: Record<string, Record<string, Candle[]>> = {};

        for (const c of allCandles) {
            if (!exportData[c.symbol]) {
                exportData[c.symbol] = {};
            }
            if (!exportData[c.symbol][c.timeframe]) {
                exportData[c.symbol][c.timeframe] = [];
            }

            // Reconstruct clean Candle object (exclude internal ID)
            const candle: Candle = {
                time: c.time,
                open: c.open,
                high: c.high,
                low: c.low,
                close: c.close,
                volume: c.volume
            };

            exportData[c.symbol][c.timeframe].push(candle);
        }

        // Sort all arrays by time
        for (const symbol in exportData) {
            for (const tf in exportData[symbol]) {
                exportData[symbol][tf].sort((a, b) => a.time - b.time);
            }
        }

        return exportData;
    }
}

// No global instance. Use Factory Pattern to manage lifecycle.
