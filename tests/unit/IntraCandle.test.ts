
import { describe, it, expect } from 'vitest';
import { MarketEngine } from '../../services/engine/MarketEngine';
import { Candle } from '../../types';

describe('MarketEngine Intra-Candle Forming', () => {
    it('should return partial candle state when mid-way through a timeframe', () => {
        const engine = new MarketEngine();
        const symbol = 'BTCUSD';

        // 1H Data: 10:00 -> 11:00
        // Full Candle: Open 100, High 150, Low 90, Close 140
        const candle1h: Candle = {
            time: 36000, // 10:00
            open: 100,
            high: 150, // Final High
            low: 90,   // Final Low
            close: 140
        };

        // 1m Data: 
        // 10:00 - 10:30 (Replay Point)
        // High so far: 120 (hasn't reached 150 yet)
        // Low so far: 95 (hasn't reached 90 yet)
        // Close at 10:30: 110
        const candles1m: Candle[] = [];
        // Generate 30 mins of data
        for (let i = 0; i < 30; i++) {
            candles1m.push({
                time: 36000 + (i * 60),
                open: 100 + i,
                high: 100 + i + 2, // Max high will be 100+29+2 = 131 roughly (below 150)
                low: 100 + i - 2,
                close: 100 + i + 1 // Final close at 10:29 will be ~130
            });
        }
        // Force specific "Tip" state at 10:30
        // Let's say at 10:30 (replay time), the price is heading up but hasn't spiked to 150 yet.
        // We simulate this by just having the 1m data available up to 10:29.

        engine.loadData(symbol, '1h', [candle1h]);
        engine.loadData(symbol, '1m', candles1m);
        engine.setMasterSymbol(symbol);

        // Replay Time: 10:29 (36000 + 29*60 = 37740)
        const replayTime = 36000 + (29 * 60);

        // Get 1H history at this time
        const history = engine.getVisibleHistory(symbol, '1h', replayTime);
        const tipCandle = history[history.length - 1];

        // EXPECTATION: 
        // The tip candle should be PARTIAL.
        // High should NOT be 150 (that happens later in the hour). 
        // It should be derived from the 1m candles [0..29].
        // 1m highs: 100+i+2 => Max at i=29 is 131.

        expect(tipCandle.time).toBe(36000);
        expect(tipCandle.open).toBe(100);

        // If "Future Peeking" (Static Data) is happening, these will fail:
        expect(tipCandle.high).toBeLessThan(150); // Should be ~131
        expect(tipCandle.low).toBeGreaterThan(90); // Should be ~95 (min i=0 => 100-2 = 98)

        // Close should be the close of the 1m candle at replayTime
        expect(tipCandle.close).toBe(130); // 100 + 29 + 1
    });

    it('should fall back to 5m data for synthesis if 1m is missing', () => {
        const engine = new MarketEngine();
        const symbol = 'ETHUSD';

        // 1H Candle: 10:00 - 11:00
        const candle1h: Candle = {
            time: 36000,
            open: 2000, high: 2100, low: 1900, close: 2050
        };

        // 5m Data only (Simulating Deep History where 1m is purged)
        // We have data from 10:00 to 10:30
        const candles5m: Candle[] = [];
        for (let i = 0; i < 6; i++) { // 6 candles = 30 mins
            candles5m.push({
                time: 36000 + (i * 300),
                open: 2000,
                high: 2010, // Max high so far is 2010, well below 2100
                low: 1990,
                close: 2005
            });
        }

        engine.loadData(symbol, '1h', [candle1h]);
        engine.loadData(symbol, '5m', candles5m); // NO 1m data loaded
        engine.setMasterSymbol(symbol);

        // Replay at 10:29:59 (Just before 10:30 candle closes, effectively covering the first 6 5m candles)
        const replayTime = 36000 + (29 * 60);

        const history = engine.getVisibleHistory(symbol, '1h', replayTime);
        const tipCandle = history[history.length - 1];

        // EXPECTATION:
        // Should NOT be the full 1H candle (High 2100).
        // Should be synthesized from 5m data (Max High 2010).

        expect(tipCandle.high).toBe(2010); // Derived from 5m
        expect(tipCandle.high).toBeLessThan(2100); // Definitely not the future high
    });
});
