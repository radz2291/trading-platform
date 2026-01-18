/**
 * MetaApiService Unit Tests
 * 
 * Run with: npx tsx tests/testMetaApiService.ts
 * 
 * Tests the caching logic and fetch behavior using mocks.
 * Does NOT make real API calls.
 */

import { Candle, Timeframe } from '../types';

// =============================================================================
// Mock Database (same as DatabaseService tests)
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
                this.data[existingIndex] = { ...this.data[existingIndex], ...candle, volume: candle.volume || 0 };
            } else {
                this.data.push({ id: this.nextId++, symbol, timeframe, ...candle, volume: candle.volume || 0 });
            }
        }
    }

    async getCandles(symbol: string, timeframe: string, limit: number = 2000): Promise<Candle[]> {
        return this.data
            .filter(c => c.symbol === symbol && c.timeframe === timeframe)
            .sort((a, b) => b.time - a.time)
            .slice(0, limit)
            .sort((a, b) => a.time - b.time)
            .map(c => ({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume }));
    }

    async clearCache(symbol?: string): Promise<void> {
        if (symbol) {
            this.data = this.data.filter(c => c.symbol !== symbol);
        } else {
            this.data = [];
        }
    }
}

// =============================================================================
// Mock MetaApiService (replicates core logic)
// =============================================================================

class MockMetaApiService {
    private db: MockDatabase;
    private apiCallCount = 0;
    private mockApiCandles: Candle[] = [];

    constructor(db: MockDatabase) {
        this.db = db;
    }

    // Set what the mock API would return
    setMockApiResponse(candles: Candle[]) {
        this.mockApiCandles = candles;
    }

    getApiCallCount(): number {
        return this.apiCallCount;
    }

    async fetchHistory(
        symbol: string,
        timeframe: Timeframe,
        options: { limit?: number; start?: Date } = { limit: 2000 }
    ): Promise<Candle[]> {
        const limit = options.limit || 2000;

        // 1. Try Local Database First (skip for deep sync)
        if (!options.start) {
            const localCandles = await this.db.getCandles(symbol, timeframe, limit);
            if (localCandles.length >= limit) {
                // Cache HIT - no API call
                return localCandles;
            }
            // Cache MISS - need API
        }

        // 2. Simulate API call
        this.apiCallCount++;
        const apiCandles = this.mockApiCandles.slice(0, limit);

        // 3. Persist to DB
        if (apiCandles.length > 0) {
            await this.db.saveCandles(symbol, timeframe, apiCandles);
        }

        return apiCandles;
    }
}

// =============================================================================
// Test Helpers
// =============================================================================

function createMockCandle(time: number, price: number = 100): Candle {
    return { time, open: price, high: price + 1, low: price - 1, close: price + 0.5, volume: 1000 };
}

function createMockCandles(count: number, startTime: number = 1700000000): Candle[] {
    return Array.from({ length: count }, (_, i) => createMockCandle(startTime + (i * 3600), 100 + i));
}

// =============================================================================
// Test Runner
// =============================================================================

let passed = 0;
let failed = 0;
let totalTests = 0;

function test(name: string, fn: () => Promise<void> | void) {
    const result = fn();
    if (result instanceof Promise) {
        result
            .then(() => { console.log(`✅ ${name}`); passed++; checkComplete(); })
            .catch((error: Error) => { console.log(`❌ ${name}\n   Error: ${error.message}`); failed++; checkComplete(); });
    } else {
        console.log(`✅ ${name}`);
        passed++;
    }
}

function checkComplete() {
    if (passed + failed === totalTests) {
        console.log('\n========================================');
        console.log(`Results: ${passed} passed, ${failed} failed`);
        console.log('========================================\n');
        if (failed > 0) process.exit(1);
        else console.log('🎉 All tests passed!\n');
    }
}

function assertEqual<T>(actual: T, expected: T, message?: string) {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error(`${message || 'Assertion failed'}\n   Expected: ${JSON.stringify(expected)}\n   Actual: ${JSON.stringify(actual)}`);
    }
}

// =============================================================================
// Tests
// =============================================================================

console.log('\n========================================');
console.log('MetaApiService Unit Tests');
console.log('========================================\n');

const tests: Array<() => Promise<void>> = [];

// Test 1: Cache HIT - No API call when cache is sufficient
tests.push(async () => {
    const db = new MockDatabase();
    const service = new MockMetaApiService(db);

    // Pre-populate cache with 100 candles
    await db.saveCandles('EURUSD', '1h', createMockCandles(100));

    // Request 50 candles - should hit cache
    const result = await service.fetchHistory('EURUSD', '1h', { limit: 50 });

    assertEqual(result.length, 50, 'Should return 50 candles');
    assertEqual(service.getApiCallCount(), 0, 'Should NOT call API (cache hit)');
});
test('Cache HIT - No API call when cache is sufficient', tests[tests.length - 1]);

// Test 2: Cache MISS - API called when cache is insufficient
tests.push(async () => {
    const db = new MockDatabase();
    const service = new MockMetaApiService(db);

    // Pre-populate cache with only 20 candles
    await db.saveCandles('EURUSD', '1h', createMockCandles(20));

    // Mock API response
    service.setMockApiResponse(createMockCandles(100));

    // Request 50 candles - cache insufficient
    const result = await service.fetchHistory('EURUSD', '1h', { limit: 50 });

    assertEqual(service.getApiCallCount(), 1, 'Should call API once (cache miss)');
    assertEqual(result.length, 50, 'Should return 50 candles from API');
});
test('Cache MISS - API called when cache is insufficient', tests[tests.length - 1]);

// Test 3: Deep sync bypasses cache check
tests.push(async () => {
    const db = new MockDatabase();
    const service = new MockMetaApiService(db);

    // Pre-populate cache with plenty of candles
    await db.saveCandles('EURUSD', '1h', createMockCandles(200));

    // Mock API response
    service.setMockApiResponse(createMockCandles(500));

    // Request with start date - should bypass cache
    const result = await service.fetchHistory('EURUSD', '1h', { start: new Date('2020-01-01') });

    assertEqual(service.getApiCallCount(), 1, 'Should call API (deep sync bypasses cache)');
});
test('Deep sync bypasses cache check', tests[tests.length - 1]);

// Test 4: API result is persisted to cache
tests.push(async () => {
    const db = new MockDatabase();
    const service = new MockMetaApiService(db);

    // Empty cache
    service.setMockApiResponse(createMockCandles(100));

    // First call - should hit API
    await service.fetchHistory('EURUSD', '1h', { limit: 50 });
    assertEqual(service.getApiCallCount(), 1, 'First call should hit API');

    // Second call - should hit cache now
    await service.fetchHistory('EURUSD', '1h', { limit: 50 });
    assertEqual(service.getApiCallCount(), 1, 'Second call should hit cache (no additional API call)');
});
test('API result is persisted to cache', tests[tests.length - 1]);

// Test 5: Different symbols don't share cache
tests.push(async () => {
    const db = new MockDatabase();
    const service = new MockMetaApiService(db);

    await db.saveCandles('EURUSD', '1h', createMockCandles(100));
    service.setMockApiResponse(createMockCandles(50));

    // EURUSD should hit cache
    await service.fetchHistory('EURUSD', '1h', { limit: 50 });
    assertEqual(service.getApiCallCount(), 0, 'EURUSD should hit cache');

    // GBPUSD has no cache - should call API
    await service.fetchHistory('GBPUSD', '1h', { limit: 50 });
    assertEqual(service.getApiCallCount(), 1, 'GBPUSD should call API');
});
test('Different symbols have separate caches', tests[tests.length - 1]);

// Test 6: Different timeframes don't share cache
tests.push(async () => {
    const db = new MockDatabase();
    const service = new MockMetaApiService(db);

    await db.saveCandles('EURUSD', '1h', createMockCandles(100));
    service.setMockApiResponse(createMockCandles(50));

    // 1h should hit cache
    await service.fetchHistory('EURUSD', '1h', { limit: 50 });
    assertEqual(service.getApiCallCount(), 0, '1h should hit cache');

    // 15m has no cache - should call API
    await service.fetchHistory('EURUSD', '15m', { limit: 50 });
    assertEqual(service.getApiCallCount(), 1, '15m should call API');
});
test('Different timeframes have separate caches', tests[tests.length - 1]);

// Test 7: Exact cache match (request equals cache size)
tests.push(async () => {
    const db = new MockDatabase();
    const service = new MockMetaApiService(db);

    await db.saveCandles('EURUSD', '1h', createMockCandles(100));
    service.setMockApiResponse(createMockCandles(200));

    // Request exactly 100 - should hit cache
    await service.fetchHistory('EURUSD', '1h', { limit: 100 });
    assertEqual(service.getApiCallCount(), 0, 'Exact match should hit cache');
});
test('Exact cache match returns from cache', tests[tests.length - 1]);

// Test 8: Request more than cache - triggers API
tests.push(async () => {
    const db = new MockDatabase();
    const service = new MockMetaApiService(db);

    await db.saveCandles('EURUSD', '1h', createMockCandles(100));
    service.setMockApiResponse(createMockCandles(200));

    // Request 101 - cache has 100, should call API
    await service.fetchHistory('EURUSD', '1h', { limit: 101 });
    assertEqual(service.getApiCallCount(), 1, 'Request > cache should call API');
});
test('Request more than cache triggers API', tests[tests.length - 1]);

totalTests = tests.length;
