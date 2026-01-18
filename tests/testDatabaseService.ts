/**
 * DatabaseService Unit Tests
 * 
 * Run with: npx tsx tests/testDatabaseService.ts
 * 
 * Tests the cache logic using a mock in-memory database.
 */

import { Candle } from '../types';

// =============================================================================
// Mock Database Implementation (mirrors AraDatabase logic)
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
            // Check if exists (by symbol + timeframe + time)
            const existingIndex = this.data.findIndex(
                c => c.symbol === symbol && c.timeframe === timeframe && c.time === candle.time
            );

            if (existingIndex !== -1) {
                // Update existing
                this.data[existingIndex] = {
                    ...this.data[existingIndex],
                    ...candle,
                    volume: candle.volume || 0
                };
            } else {
                // Insert new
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
            .sort((a, b) => b.time - a.time) // Reverse (newest first)
            .slice(0, limit)
            .sort((a, b) => a.time - b.time); // Resort by time ascending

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

    // For testing
    getDataCount(): number {
        return this.data.length;
    }
}

// =============================================================================
// Test Helpers
// =============================================================================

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

// =============================================================================
// Test Runner
// =============================================================================

let passed = 0;
let failed = 0;

function test(name: string, fn: () => Promise<void> | void) {
    const result = fn();
    if (result instanceof Promise) {
        result
            .then(() => {
                console.log(`✅ ${name}`);
                passed++;
                checkComplete();
            })
            .catch((error: Error) => {
                console.log(`❌ ${name}`);
                console.log(`   Error: ${error.message}`);
                failed++;
                checkComplete();
            });
    } else {
        console.log(`✅ ${name}`);
        passed++;
    }
}

let totalTests = 0;
function checkComplete() {
    if (passed + failed === totalTests) {
        console.log('\n========================================');
        console.log(`Results: ${passed} passed, ${failed} failed`);
        console.log('========================================\n');
        if (failed > 0) {
            process.exit(1);
        } else {
            console.log('🎉 All tests passed!\n');
        }
    }
}

function assertEqual<T>(actual: T, expected: T, message?: string) {
    const actualStr = JSON.stringify(actual);
    const expectedStr = JSON.stringify(expected);
    if (actualStr !== expectedStr) {
        throw new Error(`${message || 'Assertion failed'}\n   Expected: ${expectedStr}\n   Actual: ${actualStr}`);
    }
}

function assertTrue(condition: boolean, message?: string) {
    if (!condition) {
        throw new Error(message || 'Assertion failed: expected true');
    }
}

// =============================================================================
// Tests
// =============================================================================

console.log('\n========================================');
console.log('DatabaseService Unit Tests');
console.log('========================================\n');

const tests: Array<() => Promise<void> | void> = [];

// Test 1: Save and retrieve candles
tests.push(async () => {
    const db = new MockDatabase();
    const candles = createMockCandles(10);

    await db.saveCandles('EURUSD', '1h', candles);
    const retrieved = await db.getCandles('EURUSD', '1h', 100);

    assertEqual(retrieved.length, 10, 'Should retrieve all saved candles');
    assertEqual(retrieved[0].time, candles[0].time, 'First candle should match');
});
test('Save and retrieve candles', tests[tests.length - 1]);

// Test 2: Limit works correctly
tests.push(async () => {
    const db = new MockDatabase();
    const candles = createMockCandles(100);

    await db.saveCandles('EURUSD', '1h', candles);
    const limited = await db.getCandles('EURUSD', '1h', 10);

    assertEqual(limited.length, 10, 'Should respect limit');
    // Should return the most recent 10 (but sorted ascending)
    assertEqual(limited[0].time, candles[90].time, 'Should return newest candles');
});
test('Limit returns most recent candles', tests[tests.length - 1]);

// Test 3: Different symbols are isolated
tests.push(async () => {
    const db = new MockDatabase();

    await db.saveCandles('EURUSD', '1h', createMockCandles(5, 1000));
    await db.saveCandles('GBPUSD', '1h', createMockCandles(3, 2000));

    const eurusd = await db.getCandles('EURUSD', '1h');
    const gbpusd = await db.getCandles('GBPUSD', '1h');

    assertEqual(eurusd.length, 5, 'EURUSD should have 5 candles');
    assertEqual(gbpusd.length, 3, 'GBPUSD should have 3 candles');
});
test('Different symbols are isolated', tests[tests.length - 1]);

// Test 4: Different timeframes are isolated
tests.push(async () => {
    const db = new MockDatabase();

    await db.saveCandles('EURUSD', '1h', createMockCandles(5, 1000));
    await db.saveCandles('EURUSD', '15m', createMockCandles(10, 2000));

    const hourly = await db.getCandles('EURUSD', '1h');
    const m15 = await db.getCandles('EURUSD', '15m');

    assertEqual(hourly.length, 5, '1h should have 5 candles');
    assertEqual(m15.length, 10, '15m should have 10 candles');
});
test('Different timeframes are isolated', tests[tests.length - 1]);

// Test 5: Upsert - duplicate times are updated, not duplicated
tests.push(async () => {
    const db = new MockDatabase();

    const originalCandles = createMockCandles(5, 1000);
    await db.saveCandles('EURUSD', '1h', originalCandles);

    // Save again with updated prices
    const updatedCandles = originalCandles.map(c => ({ ...c, close: 999 }));
    await db.saveCandles('EURUSD', '1h', updatedCandles);

    const retrieved = await db.getCandles('EURUSD', '1h');
    assertEqual(retrieved.length, 5, 'Should not duplicate candles');
    assertEqual(retrieved[0].close, 999, 'Should update existing candle');
});
test('Upsert updates existing candles', tests[tests.length - 1]);

// Test 6: Clear cache for specific symbol
tests.push(async () => {
    const db = new MockDatabase();

    await db.saveCandles('EURUSD', '1h', createMockCandles(5));
    await db.saveCandles('GBPUSD', '1h', createMockCandles(5));

    await db.clearCache('EURUSD');

    const eurusd = await db.getCandles('EURUSD', '1h');
    const gbpusd = await db.getCandles('GBPUSD', '1h');

    assertEqual(eurusd.length, 0, 'EURUSD should be cleared');
    assertEqual(gbpusd.length, 5, 'GBPUSD should be intact');
});
test('Clear cache for specific symbol', tests[tests.length - 1]);

// Test 7: Clear entire cache
tests.push(async () => {
    const db = new MockDatabase();

    await db.saveCandles('EURUSD', '1h', createMockCandles(5));
    await db.saveCandles('GBPUSD', '1h', createMockCandles(5));

    await db.clearCache();

    assertEqual(db.getDataCount(), 0, 'All data should be cleared');
});
test('Clear entire cache', tests[tests.length - 1]);

// Test 8: getSymbolStats returns correct stats
tests.push(async () => {
    const db = new MockDatabase();

    const candles = createMockCandles(100, 1000);
    await db.saveCandles('EURUSD', '1h', candles);
    await db.saveCandles('EURUSD', '15m', createMockCandles(50, 5000));

    const stats = await db.getSymbolStats('EURUSD');

    assertEqual(stats['1h'].count, 100, '1h count should be 100');
    assertEqual(stats['1h'].start, 1000, '1h start should be 1000');
    assertEqual(stats['15m'].count, 50, '15m count should be 50');
    assertTrue(!stats['1d'], '1d should not exist');
});
test('getSymbolStats returns correct statistics', tests[tests.length - 1]);

// Test 9: Empty query returns empty array
tests.push(async () => {
    const db = new MockDatabase();

    const result = await db.getCandles('NONEXISTENT', '1h');
    assertEqual(result.length, 0, 'Should return empty array for unknown symbol');
});
test('Empty query returns empty array', tests[tests.length - 1]);

// Test 10: Candles returned in chronological order
tests.push(async () => {
    const db = new MockDatabase();

    // Insert in random order
    await db.saveCandles('EURUSD', '1h', [
        createMockCandle(3000),
        createMockCandle(1000),
        createMockCandle(2000),
    ]);

    const retrieved = await db.getCandles('EURUSD', '1h');

    assertTrue(retrieved[0].time < retrieved[1].time, 'First should be oldest');
    assertTrue(retrieved[1].time < retrieved[2].time, 'Second should be middle');
});
test('Candles returned in chronological order', tests[tests.length - 1]);

totalTests = tests.length;
