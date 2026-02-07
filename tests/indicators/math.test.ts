
import { describe, it, expect } from 'vitest';
import { calculateSMA, calculateEMA, calculateRSI } from '../../indicators/lib';

describe('Shared Math Library', () => {
    describe('SMA', () => {
        it('should calculate simple moving average correctly', () => {
            const data = [10, 20, 30, 40, 50];
            const sma = calculateSMA(data, 3);
            // [NaN, NaN, 20, 30, 40]
            expect(sma[0]).toBeNaN();
            expect(sma[1]).toBeNaN();
            expect(sma[2]).toBe(20); // (10+20+30)/3
            expect(sma[3]).toBe(30); // (20+30+40)/3
            expect(sma[4]).toBe(40); // (30+40+50)/3
        });
    });

    describe('EMA', () => {
        it('should calculate exponential moving average correctly', () => {
            const data = [10, 10, 10, 20, 20];
            const ema = calculateEMA(data, 3);
            // [NaN, NaN, 10, 15, 17.5]
            expect(ema[2]).toBe(10);
            expect(ema[3]).toBe(15);
            expect(ema[4]).toBe(17.5);
        });
    });

    describe('RSI', () => {
        it('should calculate RSI correctly', () => {
            // Simple up trend
            const data = [
                10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
                20, 21, 22, 23, 24 // 14 changes
            ];
            // 14 periods = index 14 (15th element)
            const rsi = calculateRSI(data, 14);
            // All gains, no losses -> RSI 100
            expect(rsi[14]).toBe(100);
        });

        it('should handle ranges', () => {
            const data = [
                100, 102, 104, 102, 104, 102, 104, 102, 104, 102,
                104, 102, 104, 102, 104 // 14 changes
            ];
            const rsi = calculateRSI(data, 14);
            // Avg Gain = ~1, Avg Loss = ~1 -> RSI ~50
            expect(rsi[14]).toBeGreaterThan(40);
            expect(rsi[14]).toBeLessThan(60);
        });
    });
});
