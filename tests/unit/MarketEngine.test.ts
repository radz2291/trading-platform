
import { describe, it, expect } from 'vitest';
import { MarketEngine } from '../../services/engine/MarketEngine';
import { Candle } from '../../types';

describe('MarketEngine Cascading Logic', () => {
    const symbol = 'BTCUSDT';

    // Aligned to 1h (and thus 15m, 5m, 1m)
    // 1700006400 / 3600 = 472224 (integer)
    const t0 = 1700006400;
    const tf5 = 300;
    const tf15 = 900;

    it('should build a forming 15m candle from two 5m candles', () => {
        const engine = new MarketEngine();
        const c15: Candle = { time: t0, open: 100, high: 110, low: 90, close: 105 };
        const c5_1: Candle = { time: t0, open: 100, high: 102, low: 98, close: 101 };
        const c5_2: Candle = { time: t0 + tf5, open: 101, high: 105, low: 100, close: 104 };

        engine.loadData(symbol, '15m', [c15]);
        engine.loadData(symbol, '5m', [c5_1, c5_2]);

        // At t0, 15m candle should show only the first 5m truth
        // (Since t0 is the start of the 15m period)
        const visibleAtT0 = engine.getVisibleHistory(symbol, '15m', t0);
        expect(visibleAtT0.length).toBe(1);
        const formingAtT0 = visibleAtT0[0];
        expect(formingAtT0.close).toBe(101);
        expect(formingAtT0.high).toBe(102);

        // At t0 + tf5, 15m candle should aggregate both 5m candles
        const visibleAtT5 = engine.getVisibleHistory(symbol, '15m', t0 + tf5);
        expect(visibleAtT5.length).toBe(1);
        const formingAtT5 = visibleAtT5[0];
        expect(formingAtT5.close).toBe(104);
        expect(formingAtT5.high).toBe(105);
        expect(formingAtT5.low).toBe(98);
    });

    it('should fall back to 1h bars if 1m and 5m are missing', () => {
        const engine = new MarketEngine();
        const c1h: Candle = { time: t0, open: 100, high: 110, low: 90, close: 105 };
        engine.loadData(symbol, '1h', [c1h]);

        const visible = engine.getVisibleHistory(symbol, '1h', t0 + 100);
        expect(visible.length).toBe(1);
        expect(visible[0].time).toBe(t0);
    });

    it('should find the next valid time across multiple timeframe streams', () => {
        const engine = new MarketEngine();
        engine.setMasterSymbol(symbol);

        engine.loadData(symbol, '1h', [{ time: t0, open: 10, high: 20, low: 5, close: 15 }]);
        engine.loadData(symbol, '15m', [
            { time: t0, open: 10, high: 12, low: 9, close: 11 },
            { time: t0 + 900, open: 11, high: 13, low: 10, close: 12 }
        ]);

        const next = engine.getNextValidTime(t0);
        expect(next).toBe(t0 + 900);
    });

    it('should ignore empty higher-priority timeframes when resolving boundaries', () => {
        const engine = new MarketEngine();
        const c1h: Candle = { time: t0, open: 100, high: 110, low: 90, close: 105 };

        // Load 1h data (populated)
        engine.loadData(symbol, '1h', [c1h]);

        // Load 1m data (empty - simulating "hydrated but empty" state)
        engine.loadData(symbol, '1m', []);

        // Should find start time from 1h, ignoring the empty 1m
        const firstTime = engine.getFirstAvailableTime(symbol);
        expect(firstTime).toBe(t0);

        // Should find latest time from 1h
        const lastTime = engine.getLatestAvailableTime(symbol);
        expect(lastTime).toBe(t0);
    });
});
