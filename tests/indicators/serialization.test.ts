
import { describe, it, expect, vi } from 'vitest';
import { Candle } from '../../types';

// Placeholder for the function we will write
function serializeCandles(candles: Candle[]): Float64Array {
    // Schema: Time, Open, High, Low, Close, Volume (6 floats per candle)
    const STRIDE = 6;
    const buffer = new Float64Array(candles.length * STRIDE);

    for (let i = 0; i < candles.length; i++) {
        const c = candles[i];
        const offset = i * STRIDE;
        buffer[offset + 0] = c.time;
        buffer[offset + 1] = c.open;
        buffer[offset + 2] = c.high;
        buffer[offset + 3] = c.low;
        buffer[offset + 4] = c.close;
        buffer[offset + 5] = c.volume || 0;
    }
    return buffer;
}

function deserializeCandles(buffer: Float64Array): Candle[] {
    const STRIDE = 6;
    const count = buffer.length / STRIDE;
    const candles: Candle[] = new Array(count);

    for (let i = 0; i < count; i++) {
        const offset = i * STRIDE;
        candles[i] = {
            time: buffer[offset + 0] as any, // Cast to time type
            open: buffer[offset + 1],
            high: buffer[offset + 2],
            low: buffer[offset + 3],
            close: buffer[offset + 4],
            volume: buffer[offset + 5],
        };
    }
    return candles;
}

describe('Candle Serialization (Zero-Copy)', () => {
    const mockCandles: Candle[] = Array.from({ length: 1000 }).map((_, i) => ({
        time: 1600000000 + i * 60,
        open: 100 + Math.random() * 10,
        high: 110 + Math.random() * 10,
        low: 90 + Math.random() * 10,
        close: 105 + Math.random() * 10,
        volume: 1000 + Math.random() * 100
    }));

    it('should correctly serialize and deserialize candles', () => {
        const buffer = serializeCandles(mockCandles);
        const result = deserializeCandles(buffer);

        expect(result.length).toBe(mockCandles.length);
        expect(result[0].time).toBe(mockCandles[0].time);
        expect(result[0].close).toBeCloseTo(mockCandles[0].close);
        expect(result[999].volume).toBeCloseTo(mockCandles[999].volume || 0);
    });

    it('should measure serialization performance (Benchmark)', () => {
        const largeSet = Array.from({ length: 100000 }).map((_, i) => ({
            time: i, open: 1, high: 2, low: 0, close: 1, volume: 100
        }));

        const start = performance.now();
        serializeCandles(largeSet);
        const end = performance.now();

        console.log(`Serialization of 100k candles took: ${(end - start).toFixed(2)}ms`);
        expect(end - start).toBeLessThan(50); // Should be very fast
    });

    it('should produce a buffer compatible with Transferable Objects', () => {
        const buffer = serializeCandles(mockCandles);
        expect(buffer.buffer).toBeInstanceOf(ArrayBuffer);
        expect(buffer.byteLength).toBe(mockCandles.length * 6 * 8);
    });
});
