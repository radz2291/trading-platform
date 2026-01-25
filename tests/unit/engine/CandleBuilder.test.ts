
import { describe, it, expect } from 'vitest';
import { CandleBuilder } from '../../../services/engine/CandleBuilder';
import { Candle, Timeframe } from '../../../types';

describe('CandleBuilder', () => {
    // Helper to create simple candles
    const createCandle = (time: number, open: number, high: number, low: number, close: number): Candle => ({
        time, open, high, low, close, volume: 100
    });

    it('should synthesize a partially formed 1h candle from 1m candles', () => {
        // Mock Data: 
        // 1h candle starts at 1000
        const dbCandle1h = createCandle(1000, 100, 110, 90, 105);

        // 1m candles within that hour
        const candles1m = [
            createCandle(1000, 100, 102, 98, 101), // Minute 0
            createCandle(1060, 101, 105, 99, 104), // Minute 1
            createCandle(1120, 104, 104, 95, 96),  // Minute 2
        ];

        // Replay time is at 1090 (halfway through Minute 1)
        // Wait, replay time logic is usually based on "latest available granular candle"
        // Let's say replay time is 1100 (after Minute 1, before Minute 2)
        const replayTime = 1100;

        // The builder should take the 1h candle, look at 1m candles, and construct the shape 
        // UP TO replayTime.
        // It should include Minute 0 and Minute 1.
        // Open: 100 (Min 0 open)
        // High: 105 (Max of Min 0 high 102 and Min 1 high 105)
        // Low: 98 (Min of Min 0 low 98 and Min 1 low 99)
        // Close: 104 (Min 1 close)

        // For this test, we need to pass the Map structure that MarketEngine uses, 
        // OR we redesign CandleBuilder to just take the arrays it needs used "Dependency Injection" style for method calls?
        // The original method accessed `this.data`. 
        // Let's assume CandleBuilder.synthesize accepts the necessary data map.

        const dataMap = new Map<Timeframe, Candle[]>();
        dataMap.set('1m', candles1m);

        const result = CandleBuilder.synthesizeTip('BTC', '1h', dbCandle1h, replayTime, dataMap);

        expect(result).toBeDefined();
        expect(result?.open).toBe(100);
        expect(result?.high).toBe(105);
        expect(result?.low).toBe(98);
        expect(result?.close).toBe(104);
        expect(result?.time).toBe(1000);
    });

    it('should return null if no granular data matches', () => {
        const dbCandle1h = createCandle(2000, 200, 210, 190, 205);
        const dataMap = new Map<Timeframe, Candle[]>(); // Empty

        const result = CandleBuilder.synthesizeTip('BTC', '1h', dbCandle1h, 2050, dataMap);

        expect(result).toBeNull();
    });
});
