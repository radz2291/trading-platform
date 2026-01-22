
import { describe, it, expect } from 'vitest';
import { ReplayEngine } from '../context/ReplayContext';
import { Candle } from '../types';

describe('ReplayEngine Advanced Navigation', () => {
    const mockHistory = {
        '1m': [
            { time: 1000, open: 1, high: 2, low: 0.5, close: 1.5, volume: 100 },
            { time: 1060, open: 1.5, high: 2.5, low: 1, close: 2, volume: 150 },
            // Gap 1120-1240
            { time: 1300, open: 2, high: 3, low: 1.5, close: 2.5, volume: 200 },
        ],
        '1h': [
            { time: 0, open: 0.5, high: 1.5, low: 0.2, close: 1, volume: 1000 },
        ]
    };

    it('should find the earliest available time across all histories', () => {
        const engine = new ReplayEngine(mockHistory);
        // Absolute earliest is in 1h history at 0
        expect(engine.findFirstAvailableTime()).toBe(0);
    });

    it('should find the earliest available time for a specific timeframe', () => {
        const engine = new ReplayEngine(mockHistory);
        // Earliest for 1m is 1000
        expect(engine.findFirstAvailableTime('1m')).toBe(1000);
    });

    it('should find the latest available time across all histories', () => {
        const engine = new ReplayEngine(mockHistory);
        // Latest is in 1m history at 1300
        expect(engine.findLatestAvailableTime()).toBe(1300);
    });

    it('should snap to current timeframe boundary when seeking', () => {
        const engine = new ReplayEngine(mockHistory);
        const TF_15M = 900;

        // Seek to 1000 (which is 00:16:40)
        // If current timeframe is 15m, it should snap to 900 (00:15:00)
        engine.seek(1000, '15m');
        expect(engine.getCurrentTime()).toBe(900);
    });

    it('should stay at earliest if seek time is before start', () => {
        const engine = new ReplayEngine(mockHistory);
        engine.seek(-500, '1m');
        expect(engine.getCurrentTime()).toBe(0);
    });
});
