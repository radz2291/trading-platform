
/**
 * ReplayEngine Unit Tests (TDD)
 * 
 * Run with: npx tsx tests/testReplayEngine.ts
 */

import { Candle, Timeframe } from '../types';

// =============================================================================
// Interfaces for the code we haven't written yet
// =============================================================================

interface ReplayState {
    currentTime: number;
    isReplayMode: boolean;
    isPlaying: boolean;
    speed: number;
}

import { ReplayEngine } from '../context/ReplayContext';

// =============================================================================
// Test Runner Helpers
// =============================================================================

let passed = 0;
let failed = 0;
let totalTests = 0;

function test(name: string, fn: () => void | Promise<void>) {
    totalTests++;
    try {
        const result = fn();
        if (result instanceof Promise) {
            result.then(() => {
                console.log(`✅ ${name}`);
                passed++;
                finish();
            }).catch(e => {
                console.log(`❌ ${name}\n   ${e.message}`);
                failed++;
                finish();
            });
        } else {
            console.log(`✅ ${name}`);
            passed++;
        }
    } catch (e: any) {
        console.log(`❌ ${name}\n   ${e.message}`);
        failed++;
    }
}

function finish() {
    if (passed + failed === totalTests) {
        console.log(`\nResults: ${passed} passed, ${failed} failed`);
        process.exit(failed > 0 ? 1 : 0);
    }
}

function assertEquals(actual: any, expected: any, msg: string) {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error(`${msg}\n   Expected: ${JSON.stringify(expected)}\n   Actual:   ${JSON.stringify(actual)}`);
    }
}

// =============================================================================
// Mock Data
// =============================================================================

const M1_DATA: Candle[] = [
    { time: 1500, open: 10, high: 12, low: 9, close: 11 }, // 10:25:00
    { time: 1560, open: 11, high: 13, low: 10, close: 12 }, // 10:26:00
    { time: 1620, open: 12, high: 14, low: 11, close: 13 }, // 10:27:00
    { time: 1680, open: 13, high: 15, low: 12, close: 14 }, // 10:28:00
    { time: 1740, open: 14, high: 16, low: 13, close: 15 }, // 10:29:00
    { time: 1800, open: 15, high: 17, low: 14, close: 16 }, // 10:30:00
];

const HISTORY = { '1m': M1_DATA };

// =============================================================================
// Tests
// =============================================================================

test('Step forward increments time by 1 minute (60s)', () => {
    const engine = new ReplayEngine(HISTORY);
    // Initial time should 1500
    assertEquals(engine.getCurrentTime(), 1500, 'Should start at 1500');

    engine.stepForward();
    assertEquals(engine.getCurrentTime(), 1560, 'Should be 1560 after step');
});

test('Visible history filters correctly for 1m (shows current)', () => {
    const engine = new ReplayEngine(HISTORY);
    // At 1620 (10:27 candle start), we should see candles 1500, 1560, AND the forming 1620
    const visible = engine.getVisibleHistory('1m', 1620);
    assertEquals(visible.length, 3, 'Should see 3 candles');
    assertEquals(visible[visible.length - 1].time, 1620, 'Last visible should be current forming candle');
});

test('Professional MTF Sync: Higher timeframe candle shows "forming" state', () => {
    const engine = new ReplayEngine(HISTORY);
    // 5m candle 10:25-10:30 starts at 1500.
    // At 10:29 (1740), the 5m chart should have 1 FORMING candle (built from first 5 mins 1500-1740)
    const visible = engine.getVisibleHistory('5m', 1740);
    assertEquals(visible.length, 1, '5m forming candle should be visible');
    assertEquals(visible[0].time, 1500, 'Forming candle should start at 1500');
});

test('Best Available Truth: Build 1h from M15 when M1 is missing', () => {
    // 1h candle starts at 3600 (01:00:00)
    // We have M15 data for 3600, 4500 (01:00, 01:15)
    // We are at 4800 (01:20:00)
    const m15Data: Candle[] = [
        { time: 3600, open: 100, high: 105, low: 95, close: 102 },
        { time: 4500, open: 102, high: 110, low: 100, close: 108 }
    ];
    const complexHistory = {
        '1h': [{ time: 3600, open: 100, high: 120, low: 80, close: 110 }], // Historical
        '15m': m15Data
        // M1 IS EMPTY
    };
    const engine = new ReplayEngine(complexHistory);

    // At 4800, we expect a forming 1h candle built from the two 15m candles
    const visible = engine.getVisibleHistory('1h', 4800);

    assertEquals(visible.length, 1, 'Should have 1 forming 1h candle');
    const forming = visible[0];
    assertEquals(forming.time, 3600, 'Forming candle starts at 3600');
    assertEquals(forming.open, 100, 'Open from first M15');
    assertEquals(forming.high, 110, 'High is max of M15s');
    assertEquals(forming.low, 95, 'Low is min of M15s');
    assertEquals(forming.close, 108, 'Close from last M15');
});

// =============================================================================
// TF-Aligned Time Utility Tests
// =============================================================================

function alignTimeToTF(rawTime: number, tfSeconds: number): number {
    return Math.floor(rawTime / tfSeconds) * tfSeconds;
}

test('alignTimeToTF snaps to 15m boundaries', () => {
    const TF_15M = 900; // 15 minutes in seconds

    // 3700 is 01:01:40 - should snap to 3600 (01:00:00)
    assertEquals(alignTimeToTF(3700, TF_15M), 3600, 'Should snap 3700 to 3600');

    // 4500 is 01:15:00 - should stay at 4500
    assertEquals(alignTimeToTF(4500, TF_15M), 4500, 'Should keep aligned time unchanged');

    // 5399 is 01:29:59 - should snap to 4500 (01:15:00)
    assertEquals(alignTimeToTF(5399, TF_15M), 4500, 'Should snap 5399 to 4500');
});

test('alignTimeToTF snaps to 1h boundaries', () => {
    const TF_1H = 3600; // 1 hour in seconds

    // 3700 is 01:01:40 - should snap to 3600 (01:00:00)
    assertEquals(alignTimeToTF(3700, TF_1H), 3600, 'Should snap to hour start');

    // 7199 is 01:59:59 - should snap to 3600 (01:00:00)
    assertEquals(alignTimeToTF(7199, TF_1H), 3600, 'Should snap 7199 to 3600');
});

finish();
