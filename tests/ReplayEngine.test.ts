
import { ReplayEngine } from '../services/ReplayEngine';
import { Candle } from '../types';

describe('ReplayEngine', () => {
    const mockM1Data: Candle[] = [
        { time: 1000, open: 1, high: 2, low: 1, close: 2 },
        { time: 1060, open: 2, high: 3, low: 2, close: 3 },
        { time: 1120, open: 3, high: 4, low: 3, close: 4 },
    ];

    const mockH1Data: Candle[] = [
        { time: 0, open: 1, high: 5, low: 1, close: 4 }, // 0 - 3600
        { time: 3600, open: 4, high: 8, low: 4, close: 8 }, // 3600 - 7200
    ];

    it('should initialize with the first M1 candle time if available', () => {
        const engine = new ReplayEngine({ '1m': mockM1Data });
        expect(engine.getCurrentTime()).toBe(1000);
    });

    it('should step forward by 60 seconds', () => {
        const engine = new ReplayEngine({ '1m': mockM1Data });
        expect(engine.getCurrentTime()).toBe(1000);

        engine.stepForward();
        expect(engine.getCurrentTime()).toBe(1060); // 1000 + 60
    });

    it('should find the next valid time (gap handling)', () => {
        // Gap between 1000 and 2000
        const gapData: Candle[] = [
            { time: 1000, open: 1, high: 1, low: 1, close: 1 },
            { time: 2000, open: 1, high: 1, low: 1, close: 1 },
        ];
        const engine = new ReplayEngine({ '1m': gapData });

        // At 1000
        const next = engine.findNextValidTime(1000);
        expect(next).toBe(2000); // Should skip to 2000
    });

    it('should perform MTF aggregation correctly (H1 from M1)', () => {
        // Advanced Test: Aggregating M1 ticks into partial H1 candle
        // Let's pretend we have a H1 candle starting at 0, and some M1 ticks inside it

        // Closed H1 candle (previous hour)
        const closedH1: Candle = { time: 0, open: 10, high: 20, low: 5, close: 15 };

        // M1 ticks for the forming hour (starts at 3600)
        const ticks: Candle[] = [
            { time: 3600, open: 15, high: 16, low: 15, close: 16 }, // Minute 0
            { time: 3660, open: 16, high: 17, low: 16, close: 17 }, // Minute 1
        ];

        const history = {
            '1h': [closedH1],
            '1m': ticks
        };

        const engine = new ReplayEngine(history);

        // Case 1: Time is before forming candle (e.g., 3500)
        // Should only show closed candle
        expect(engine.getVisibleHistory('1h', 3500)).toHaveLength(0); // 3500 < 0+3600 so not even first one is closed? wait. 0+3600=3600. 3500 < 3600. Yes.

        // Wait, logic says: c.time + dur <= currentTime
        // 0 + 3600 = 3600. 
        // if currentTime is 3600, then (3600 <= 3600) is true.
        expect(engine.getVisibleHistory('1h', 3600)).toHaveLength(2); // Closed H1 + Forming H1 (tick at 3600)

        // Case 2: Time is inside forming candle (e.g., 3600) - Only the first tick exists at exactly 3600?
        // Period start is 3600.
        // ticks filtered >= 3600 && <= 3600 -> returns first tick.
        // visible should be [closedH1, forming]
        const visibleAt3600 = engine.getVisibleHistory('1h', 3600);
        expect(visibleAt3600).toHaveLength(2);
        expect(visibleAt3600[1].close).toBe(16);

        // Case 3: Time is 3660 (Minute 1)
        // ticks filtered >= 3600 && <= 3660 -> returns both ticks
        // forming high should be max(16, 17) = 17
        const visibleAt3660 = engine.getVisibleHistory('1h', 3660);
        expect(visibleAt3660).toHaveLength(2);
        expect(visibleAt3660[1].high).toBe(17);
        expect(visibleAt3660[1].close).toBe(17);
    });

    it('should seek correctly aligning to timeframe', () => {
        const engine = new ReplayEngine({ '1m': mockM1Data });

        // Seek to 1030 with 1m timeframe alignment -> should floor to 1020? No, 1m is 60s. 
        // 1030 / 60 = 17.16... * 60 = 1020.
        engine.seek(1030, '1m');
        expect(engine.getCurrentTime()).toBe(1020);
    });
});
