
import { Candle, Timeframe } from '../types';

// =============================================================================
// Constants & Utilities
// =============================================================================

export const TF_SECONDS: Record<Timeframe, number> = {
    '1m': 60,
    '5m': 300,
    '15m': 900,
    '30m': 1800,
    '1h': 3600,
    '4h': 14400,
    '1d': 86400,
    '1w': 604800,
    '1mn': 2592000,
};

/**
 * ReplayEngine: Pure logic for handling temporal navigation and MTF sync.
 * Separated from React for TDD reliability.
 */
export class ReplayEngine {
    private currentTime: number = 0;

    constructor(private history: Record<string, Candle[]> = {}) {
        // Default to the first candle of 1m history if available
        if (history['1m'] && history['1m'].length > 0) {
            this.currentTime = history['1m'][0].time;
        }
    }

    getCurrentTime(): number {
        return this.currentTime;
    }

    setCurrentTime(time: number): void {
        this.currentTime = time;
    }

    stepForward(): void {
        this.currentTime += 60; // Base unit is always 1 minute
    }

    stepBackward(): void {
        this.currentTime -= 60;
    }

    /**
     * Professional MTF Filter with Best Available Truth (Cascading Aggregation)
     * 1. Get closed candles where time + dur <= currentTime
     * 2. Build the "forming" candle from the most granular available LTF ticks
     */
    getVisibleHistory(timeframe: Timeframe, currentTime: number): Candle[] {
        const data = this.history[timeframe] || [];
        const dur = TF_SECONDS[timeframe];

        // 1. Closed candles
        const closed = data.filter(c => c.time + dur <= currentTime);

        // 2. Forming candle
        if (timeframe === '1m') {
            const current1m = (this.history['1m'] || []).find(c => c.time === currentTime);
            if (current1m) return [...closed, current1m];
            return closed;
        }

        // Find the best available sub-timeframe for aggregation
        const tfs: Timeframe[] = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w', '1mn'];
        const currentIdx = tfs.indexOf(timeframe);
        const subTfs = tfs.slice(0, currentIdx).reverse(); // Try most granular first: ..., 15m, 5m, 1m

        const periodStart = Math.floor(currentTime / dur) * dur;

        for (const subTf of subTfs) {
            const subData = this.history[subTf] || [];
            const ticks = subData.filter(c => c.time >= periodStart && c.time <= currentTime);

            if (ticks.length > 0) {
                const forming: Candle = {
                    time: periodStart,
                    open: ticks[0].open,
                    high: Math.max(...ticks.map(t => t.high)),
                    low: Math.min(...ticks.map(t => t.low)),
                    close: ticks[ticks.length - 1].close,
                    volume: ticks.reduce((sum, t) => sum + (t.volume || 0), 0)
                };
                return [...closed, forming];
            }
        }

        return closed;
    }

    /**
     * Finds the next valid timestamp where data exists across any timeframe.
     * Prevents "Ghost Candles" by ensuring the clock only lands on actual data points during gaps.
     */
    findNextValidTime(currentTime: number): number | null {
        const allCandles = Object.values(this.history).flat();
        if (allCandles.length === 0) return null;

        const nextCandles = allCandles
            .filter(c => c.time > currentTime)
            .sort((a, b) => a.time - b.time);

        return nextCandles.length > 0 ? nextCandles[0].time : null;
    }

    /**
     * Updates the current time with boundary checks and timeframe alignment.
     */
    seek(time: number, timeframe?: Timeframe): void {
        const first = this.findFirstAvailableTime();
        const latest = this.findLatestAvailableTime();

        let targetTime = time;

        // Only clamp if we have known data boundaries
        if (first !== null && latest !== null) {
            targetTime = Math.max(first, Math.min(time, latest));
        }

        if (timeframe) {
            const dur = TF_SECONDS[timeframe];
            targetTime = Math.floor(targetTime / dur) * dur;
        }

        this.currentTime = targetTime;
    }

    /**
     * Finds the absolute earliest timestamp.
     * If timeframe is provided, finds the first candle of that timeframe.
     */
    findFirstAvailableTime(timeframe?: Timeframe): number | null {
        if (timeframe) {
            const data = this.history[timeframe] || [];
            if (data.length === 0) return this.findFirstAvailableTime(); // Fallback to absolute earliest
            return data[0].time;
        }

        const allCandles = Object.values(this.history).flat();
        if (allCandles.length === 0) return null;
        return Math.min(...allCandles.map(c => c.time));
    }

    /**
     * Finds the absolute latest timestamp across all available histories.
     */
    findLatestAvailableTime(): number | null {
        const allCandles = Object.values(this.history).flat();
        if (allCandles.length === 0) return null;
        return Math.max(...allCandles.map(c => c.time));
    }
}
