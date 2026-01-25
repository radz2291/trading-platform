
import { describe, it, expect } from 'vitest';
import { MarketEngine } from '../../services/engine/MarketEngine';
import { Candle } from '../../types';

describe('MarketEngine Replay Robustness', () => {
    it('should respect coarse data when granular data is missing (Cascading Time)', () => {
        const engine = new MarketEngine();
        const symbol = 'BTCUSD';

        // Scenario: 
        // 4h Data covers 1000 -> 5000 (timestamps)
        // 1m Data covers 4000 -> 5000 (timestamps)

        const coarseCandles: Candle[] = [
            { time: 1000, open: 1, high: 2, low: 0, close: 1 },
            { time: 2000, open: 1, high: 2, low: 0, close: 1 }, // We are jumping here
            { time: 3000, open: 1, high: 2, low: 0, close: 1 }, // Next valid time should be 3000
            { time: 4000, open: 1, high: 2, low: 0, close: 1 },
            { time: 5000, open: 1, high: 2, low: 0, close: 1 }
        ];

        const granularCandles: Candle[] = [
            { time: 4000, open: 1, high: 2, low: 0, close: 1 },
            { time: 4010, open: 1, high: 2, low: 0, close: 1 },
            { time: 4020, open: 1, high: 2, low: 0, close: 1 }
        ];

        engine.loadData(symbol, '4h', coarseCandles);
        engine.loadData(symbol, '1m', granularCandles);
        engine.setMasterSymbol(symbol);

        // 1. Current Time = 2000 (inside 4h, before 1m)
        // Legacy behavior: would skip to 4000 (start of 1m) or break
        // Desired behavior: return 3000 (next 4h candle)
        const nextTime = engine.getNextValidTime(2000);

        expect(nextTime).toBe(3000);
    });

    it('should switch to granular precision when available', () => {
        const engine = new MarketEngine();
        const symbol = 'BTCUSD';

        // 4000 is shared. 4010 is 1m only.
        const coarseCandles: Candle[] = [
            { time: 4000, open: 1, high: 1, low: 1, close: 1 },
            { time: 5000, open: 1, high: 1, low: 1, close: 1 }
        ];

        const granularCandles: Candle[] = [
            { time: 4000, open: 1, high: 1, low: 1, close: 1 },
            { time: 4010, open: 1, high: 1, low: 1, close: 1 }, // Granular step
            { time: 4020, open: 1, high: 1, low: 1, close: 1 }
        ];

        engine.loadData(symbol, '4h', coarseCandles);
        engine.loadData(symbol, '1m', granularCandles);
        engine.setMasterSymbol(symbol);

        // At 4000, next valid time should be 4010 (1m), not 5000 (4h)
        const nextTime = engine.getNextValidTime(4000);
        expect(nextTime).toBe(4010);
    });
});
