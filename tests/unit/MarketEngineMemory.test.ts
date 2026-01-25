import { describe, it, expect } from 'vitest';
import { MarketEngine } from '../../services/engine/MarketEngine';
import { Candle } from '../../types';

describe('MarketEngine Memory Optimization', () => {
    const symbol = 'BTCUSDT';
    const MAX_CACHE_SIZE = 10000;

    // Helper to generate N candles
    const generateCandles = (count: number, startTime: number): Candle[] => {
        const candles: Candle[] = [];
        for (let i = 0; i < count; i++) {
            candles.push({
                time: startTime + i * 60, // 1m candles
                open: 100,
                high: 100,
                low: 100,
                close: 100
            });
        }
        return candles;
    };

    it('should respect MAX_CACHE_SIZE limit', () => {
        const engine = new MarketEngine();
        const candles = generateCandles(12000, 1000000); // 12k candles

        engine.loadData(symbol, '1m', candles);

        const storedLength = engine.getDataLength(symbol, '1m');
        expect(storedLength).toBe(MAX_CACHE_SIZE);
    });

    it('should keep the latest data when overflowing', () => {
        const engine = new MarketEngine();
        // Generate 0 to 11999 (times)
        // Expected to keep 2000 to 11999
        const candles = generateCandles(12000, 0);

        engine.loadData(symbol, '1m', candles);

        const stored = engine.getAllData(symbol, '1m');
        expect(stored.length).toBe(MAX_CACHE_SIZE);

        // Latest candle should be the last one generated
        expect(stored[stored.length - 1].time).toBe(candles[candles.length - 1].time);

        // First candle should be the 2001th candle (index 2000)
        expect(stored[0].time).toBe(candles[2000].time);
    });

    it('should handle incremental pushes correctly (Sliding Window)', () => {
        const engine = new MarketEngine();

        // 1. Load initial 8000
        const batch1 = generateCandles(8000, 0);
        engine.loadData(symbol, '1m', batch1);
        expect(engine.getDataLength(symbol, '1m')).toBe(8000);

        // 2. Load another 3000 (Total 11000 generated, 1k overlap or new? continuously increasing time)
        // batch1 ends at 7999 * 60. batch2 starts at 8000 * 60.
        const batch2 = generateCandles(3000, 8000 * 60);
        engine.loadData(symbol, '1m', batch2);

        // Should be capped at 10000
        const stored = engine.getAllData(symbol, '1m');
        expect(stored.length).toBe(MAX_CACHE_SIZE);

        // Verification:
        // We had 8000. Added 3000. Total 11000.
        // Should have dropped the first 1000.
        // Oldest should be time index 1000 (1000 * 60)
        expect(stored[0].time).toBe(1000 * 60);
        // Newest should be last of batch2 (10999 * 60)
        expect(stored[stored.length - 1].time).toBe(10999 * 60);
    });

    it('should return empty for out-of-bounds history requests', () => {
        const engine = new MarketEngine();
        const candles = generateCandles(1000, 500000); // Start at 500,000
        engine.loadData(symbol, '1m', candles);

        // Request data for time 100,000 (way before loaded data)
        const history = engine.getVisibleHistory(symbol, '1m', 100000);
        expect(history).toEqual([]);
    });

    it('should correctly merge and sort out-of-order data', () => {
        const engine = new MarketEngine();

        // Late data: 1000 -> 1100
        const batch2 = generateCandles(2, 1000);
        // Early data: 0 -> 100
        const batch1 = generateCandles(2, 0);

        // Load late first
        engine.loadData(symbol, '1m', batch2);
        // Load early second
        engine.loadData(symbol, '1m', batch1);

        const stored = engine.getAllData(symbol, '1m');
        expect(stored.length).toBe(4);

        // Ensure sorted
        expect(stored[0].time).toBe(0);
        expect(stored[1].time).toBe(60);
        expect(stored[2].time).toBe(1000);
        expect(stored[3].time).toBe(1060);
    });
});
