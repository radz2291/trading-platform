
import { describe, it, expect, beforeEach } from 'vitest';
import { Candle } from '../../types';

// =============================================================================
// Mock Database Implementation (mirrors production AraDatabase logic for testing)
// This logic was ported from tests/testDatabaseService.ts as requested.
// =============================================================================

interface CachedCandle extends Candle {
    id?: number;
    symbol: string;
    timeframe: string;
}

class MockDatabase {
    private data: CachedCandle[] = [];
    private nextId = 1;

    async saveCandles(symbol: string, timeframe: string, candles: Candle[]): Promise<void> {
        for (const candle of candles) {
            const existingIndex = this.data.findIndex(
                c => c.symbol === symbol && c.timeframe === timeframe && c.time === candle.time
            );

            if (existingIndex !== -1) {
                this.data[existingIndex] = {
                    ...this.data[existingIndex],
                    ...candle,
                    volume: candle.volume || 0
                };
            } else {
                this.data.push({
                    id: this.nextId++,
                    symbol,
                    timeframe,
                    ...candle,
                    volume: candle.volume || 0
                });
            }
        }
    }

    async getCandles(symbol: string, timeframe: string, limit: number = 2000): Promise<Candle[]> {
        const filtered = this.data
            .filter(c => c.symbol === symbol && c.timeframe === timeframe)
            .sort((a, b) => b.time - a.time)
            .slice(0, limit)
            .sort((a, b) => a.time - b.time);

        return filtered.map(c => ({
            time: c.time,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
            volume: c.volume
        }));
    }

    async clearCache(symbol?: string): Promise<void> {
        if (symbol) {
            this.data = this.data.filter(c => c.symbol !== symbol);
        } else {
            this.data = [];
        }
    }

    async getSymbolStats(symbol: string): Promise<Record<string, { count: number; start: number; end: number }>> {
        const timeframes = ['1m', '5m', '15m', '1h', '4h', '1d'];
        const stats: Record<string, { count: number; start: number; end: number }> = {};

        for (const tf of timeframes) {
            const filtered = this.data
                .filter(c => c.symbol === symbol && c.timeframe === tf)
                .sort((a, b) => a.time - b.time);

            if (filtered.length > 0) {
                stats[tf] = {
                    count: filtered.length,
                    start: filtered[0].time,
                    end: filtered[filtered.length - 1].time
                };
            }
        }
        return stats;
    }

    getDataCount(): number {
        return this.data.length;
    }
}

function createMockCandle(time: number, price: number = 100): Candle {
    return {
        time,
        open: price,
        high: price + 1,
        low: price - 1,
        close: price + 0.5,
        volume: 1000
    };
}

function createMockCandles(count: number, startTime: number = 1700000000): Candle[] {
    return Array.from({ length: count }, (_, i) =>
        createMockCandle(startTime + (i * 3600), 100 + i)
    );
}

describe('DatabaseService Logic (Standardized)', () => {
    let db: MockDatabase;

    beforeEach(() => {
        db = new MockDatabase();
    });

    it('should save and retrieve candles', async () => {
        const candles = createMockCandles(10);
        await db.saveCandles('EURUSD', '1h', candles);
        const retrieved = await db.getCandles('EURUSD', '1h', 100);
        expect(retrieved).toHaveLength(10);
        expect(retrieved[0].time).toBe(candles[0].time);
    });

    it('should respect limit and return newest candles', async () => {
        const candles = createMockCandles(100);
        await db.saveCandles('EURUSD', '1h', candles);
        const limited = await db.getCandles('EURUSD', '1h', 10);
        expect(limited).toHaveLength(10);
        expect(limited[0].time).toBe(candles[90].time);
    });

    it('should isolate different symbols and timeframes', async () => {
        await db.saveCandles('EURUSD', '1h', createMockCandles(5, 1000));
        await db.saveCandles('GBPUSD', '1h', createMockCandles(3, 2000));
        await db.saveCandles('EURUSD', '15m', createMockCandles(10, 3000));

        expect(await db.getCandles('EURUSD', '1h')).toHaveLength(5);
        expect(await db.getCandles('GBPUSD', '1h')).toHaveLength(3);
        expect(await db.getCandles('EURUSD', '15m')).toHaveLength(10);
    });

    it('should update existing candles on upsert', async () => {
        const original = createMockCandles(5, 1000);
        await db.saveCandles('EURUSD', '1h', original);

        const updated = original.map(c => ({ ...c, close: 999 }));
        await db.saveCandles('EURUSD', '1h', updated);

        const retrieved = await db.getCandles('EURUSD', '1h');
        expect(retrieved).toHaveLength(5);
        expect(retrieved[0].close).toBe(999);
    });

    it('should clear cache for specific symbol or entire DB', async () => {
        await db.saveCandles('EURUSD', '1h', createMockCandles(5));
        await db.saveCandles('GBPUSD', '1h', createMockCandles(5));

        await db.clearCache('EURUSD');
        expect(await db.getCandles('EURUSD', '1h')).toHaveLength(0);
        expect(await db.getCandles('GBPUSD', '1h')).toHaveLength(5);

        await db.clearCache();
        expect(db.getDataCount()).toBe(0);
    });

    it('should return correct symbol stats', async () => {
        await db.saveCandles('EURUSD', '1h', createMockCandles(100, 1000));
        await db.saveCandles('EURUSD', '15m', createMockCandles(50, 5000));

        const stats = await db.getSymbolStats('EURUSD');
        expect(stats['1h'].count).toBe(100);
        expect(stats['1h'].start).toBe(1000);
        expect(stats['15m'].count).toBe(50);
        expect(stats['1d']).toBeUndefined();
    });

    it('should return candles in chronological order regardless of insertion order', async () => {
        await db.saveCandles('EURUSD', '1h', [
            createMockCandle(3000),
            createMockCandle(1000),
            createMockCandle(2000),
        ]);

        const retrieved = await db.getCandles('EURUSD', '1h');
        expect(retrieved[0].time).toBe(1000);
        expect(retrieved[1].time).toBe(2000);
        expect(retrieved[2].time).toBe(3000);
    });
});
