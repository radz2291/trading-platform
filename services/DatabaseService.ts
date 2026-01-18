import Dexie, { Table } from 'dexie';
import { Candle } from '../types';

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

export class AraDatabase extends Dexie {
    candles!: Table<CachedCandle>;

    constructor() {
        super('AraDatabase');
        this.version(1).stores({
            candles: '++id, [symbol+timeframe], time' // Compound index for fast lookups
        });
    }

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

    async getCandles(symbol: string, timeframe: string, limit: number = 2000): Promise<Candle[]> {
        const results = await this.candles
            .where('[symbol+timeframe]')
            .equals([symbol, timeframe])
            .reverse()
            .limit(limit)
            .toArray();

        return results
            .sort((a, b) => a.time - b.time)
            .map(c => ({
                time: c.time,
                open: c.open,
                high: c.high,
                low: c.low,
                close: c.close,
                volume: c.volume
            }));
    }

    async clearSymbol(symbol: string) {
        await this.candles.where('symbol').equals(symbol).delete();
    }

    async getSymbolStats(symbol: string): Promise<Record<string, { count: number; start: number; end: number }>> {
        const timeframes = ['1m', '5m', '15m', '1h', '4h', '1d'];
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
}

export const db = new AraDatabase();
