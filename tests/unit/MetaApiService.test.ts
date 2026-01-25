
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Candle, Timeframe } from '../../types';

// =============================================================================
// Mock MetaApiService Logic (Ported from tests/testMetaApiService.ts)
// =============================================================================

// Mock DB matches the logic used in the original ad-hoc test
class MockDB {
    private data: Record<string, Candle[]> = {};

    async saveCandles(symbol: string, timeframe: string, candles: Candle[]): Promise<void> {
        const key = `${symbol}_${timeframe}`;
        const existing = this.data[key] || [];

        for (const candle of candles) {
            const idx = existing.findIndex(c => c.time === candle.time);
            if (idx !== -1) existing[idx] = candle;
            else existing.push(candle);
        }

        this.data[key] = existing.sort((a, b) => a.time - b.time);
    }

    async getCandles(symbol: string, timeframe: string, limit: number): Promise<Candle[]> {
        const key = `${symbol}_${timeframe}`;
        const all = this.data[key] || [];
        return all.slice(-limit);
    }
}

// Emulate the actual service logic
class EmulatedMetaApiService {
    public apiCallCount = 0;
    public mockApiCandles: Candle[] = [];

    constructor(private db: MockDB) { }

    async fetchHistory(
        symbol: string,
        timeframe: Timeframe,
        options: { limit?: number; start?: Date } = { limit: 2000 }
    ): Promise<Candle[]> {
        const limit = options.limit || 2000;

        if (!options.start) {
            const local = await this.db.getCandles(symbol, timeframe, limit);
            if (local.length >= limit) return local;
        }

        this.apiCallCount++;
        const apiResult = this.mockApiCandles.slice(0, limit);
        if (apiResult.length > 0) {
            await this.db.saveCandles(symbol, timeframe, apiResult);
        }
        return apiResult;
    }
}

function createMockCandles(count: number, startTime: number = 1700000000): Candle[] {
    return Array.from({ length: count }, (_, i) => ({
        time: startTime + (i * 3600),
        open: 100 + i, high: 101 + i, low: 99 + i, close: 100.5 + i, volume: 1000
    }));
}

describe('MetaApiService Caching Logic', () => {
    let db: MockDB;
    let service: EmulatedMetaApiService;

    beforeEach(() => {
        db = new MockDB();
        service = new EmulatedMetaApiService(db);
    });

    it('should hit cache and NOT call API if local data is sufficient', async () => {
        await db.saveCandles('EURUSD', '1h', createMockCandles(100));
        const result = await service.fetchHistory('EURUSD', '1h', { limit: 50 });

        expect(result).toHaveLength(50);
        expect(service.apiCallCount).toBe(0);
    });

    it('should call API if cache is insufficient', async () => {
        await db.saveCandles('EURUSD', '1h', createMockCandles(20));
        service.mockApiCandles = createMockCandles(100);

        const result = await service.fetchHistory('EURUSD', '1h', { limit: 50 });

        expect(service.apiCallCount).toBe(1);
        expect(result).toHaveLength(50);
    });

    it('should bypass cache for deep sync (start date provided)', async () => {
        await db.saveCandles('EURUSD', '1h', createMockCandles(200));
        service.mockApiCandles = createMockCandles(500);

        await service.fetchHistory('EURUSD', '1h', { start: new Date('2024-01-01') });

        expect(service.apiCallCount).toBe(1);
    });

    it('should persist API results to cache', async () => {
        service.mockApiCandles = createMockCandles(100);

        await service.fetchHistory('EURUSD', '1h', { limit: 50 });
        expect(service.apiCallCount).toBe(1);

        await service.fetchHistory('EURUSD', '1h', { limit: 50 });
        expect(service.apiCallCount).toBe(1); // Still 1, 2nd call hit cache
    });

    it('should isolate different symbols and timeframes in cache', async () => {
        await db.saveCandles('EURUSD', '1h', createMockCandles(100));
        service.mockApiCandles = createMockCandles(50);

        await service.fetchHistory('EURUSD', '1h', { limit: 50 });
        expect(service.apiCallCount).toBe(0); // Cache hit

        await service.fetchHistory('GBPUSD', '1h', { limit: 50 });
        expect(service.apiCallCount).toBe(1); // Cache miss

        await service.fetchHistory('EURUSD', '15m', { limit: 50 });
        expect(service.apiCallCount).toBe(2); // Cache miss
    });
});
