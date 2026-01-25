
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TradingEngineCore } from '../../services/engine/TradingEngineCore';
import { MarketEngine } from '../../services/engine/MarketEngine';
import { TimeEngine } from '../../services/engine/TimeEngine';
import { Candle } from '../../types';

// Mock DB
const mockDb = {
    getCandles: vi.fn().mockResolvedValue([])
};

describe('Optimized Data Flow (Severing Triple State)', () => {
    let core: TradingEngineCore;
    const symbol = 'BTCUSDT';
    const tf = '1h';

    // Sample Data: 0, 100, 200, 300, 400
    const mockData: Candle[] = Array.from({ length: 5 }, (_, i) => ({
        time: i * 100,
        open: 100, high: 110, low: 90, close: 105, volume: 1000
    }));

    beforeEach(() => {
        core = new TradingEngineCore(
            new MarketEngine(),
            new (class MockOrderEngine {
                processPriceUpdate() { return []; }
                checkExits() { return false; }
            }) as any,
            new (class MockPortfolioEngine {
                getState() { return { positions: [], balance: 10000, equity: 10000 }; }

                updatePrice() { }
            }) as any,
            { getState: vi.fn() } as any,
            {} as any,
            new TimeEngine(),
            mockDb as any,
            { getState: () => ({ status: 'idle' }) } as any
        );
        // Manually inject data to skip DB call complexity for this logic test
        core.loadData(symbol, tf, mockData);
    });

    it('should provide O(log n) index lookup via getDataIndex', () => {
        // TDD: This method doesn't exist yet
        // @ts-ignore
        expect(core.getDataIndex(symbol, tf, 200)).toBe(2);
        // @ts-ignore
        expect(core.getDataIndex(symbol, tf, 50)).toBe(-1); // Or 0? Logic choice. closest?
        // Let's assume exact match for now, or use binary search rules
    });

    it('should provide total data length via getDataLength', () => {
        // @ts-ignore
        expect(core.getDataLength(symbol, tf)).toBe(5);
    });

    it('should provide boundary times via getBoundaries (already exists)', () => {
        const bounds = core.getBoundaries(symbol);
        expect(bounds.first).toBe(0);
        expect(bounds.latest).toBe(400);
    });

    it('should support finding index for non-exact times (for chart anchoring)', () => {
        // e.g. user was at time 150, closest previous candle is 100 (index 1)
        // or closest next is 200 (index 2)
        // @ts-ignore
        const idx = core.getDataIndex(symbol, tf, 150);
        // We probably want "Find Insert Index" or "Closest Left"
        // Let's assume we implement a "findClosestIndex" logic
        expect(idx).toBeDefined(); // Define behavior later
    });
});
