
import { Candle, Timeframe, EnginePrice } from '../../types';
import { CandleBuilder } from './CandleBuilder';

export type { EnginePrice } from '../../types';

export class MarketEngine {
    private data: Map<string, Map<Timeframe, Candle[]>> = new Map();
    private masterSymbol: string | null = null;
    private readonly MAX_CACHE_SIZE = 100000;

    loadData(symbol: string, timeframe: Timeframe, candles: Candle[]) {
        if (!this.data.has(symbol)) {
            this.data.set(symbol, new Map());
        }

        const tfMap = this.data.get(symbol)!;
        const currentCandles = tfMap.get(timeframe) || [];

        // Merge strategies:
        // 1. Combine arrays
        // 2. Sort by time
        // 3. Deduplicate (using map by time)
        // 4. Slice to MAX_CACHE_SIZE

        const combined = [...currentCandles, ...candles];

        // Deduplicate using Map (Last write wins for same timestamp)
        const dedupMap = new Map<number, Candle>();
        // Pre-sort is not strictly required for Dedup but good for stability if we cared about insertion order
        // We will sort *after* dedup to ensure the final array is time-ordered
        for (const c of combined) {
            dedupMap.set(c.time, c);
        }

        const uniqueSorted = Array.from(dedupMap.values()).sort((a, b) => a.time - b.time);

        // Apply Sliding Window: Keep only the latest MAX_CACHE_SIZE
        const sliced = uniqueSorted.slice(-this.MAX_CACHE_SIZE);

        tfMap.set(timeframe, sliced);
    }

    /**
     * Fast-path for initial data loading.
     * Assumes 'candles' are already sorted and deduplicated (from DB).
     * Replaces existing data for this timeframe.
     */
    initData(symbol: string, timeframe: Timeframe, candles: Candle[]) {
        if (!this.data.has(symbol)) {
            this.data.set(symbol, new Map());
        }

        // Deduplicate before setting (safety for DB corruption or overlapping syncs)
        const dedupMap = new Map<number, Candle>();
        for (const c of candles) {
            dedupMap.set(c.time, c);
        }
        const uniqueSorted = Array.from(dedupMap.values()).sort((a, b) => a.time - b.time);

        this.data.get(symbol)!.set(timeframe, uniqueSorted);
    }

    setMasterSymbol(symbol: string) {
        this.masterSymbol = symbol;
    }

    getMasterSymbol(): string | null {
        return this.masterSymbol;
    }

    /**
     * Returns the price (close) of a symbol at a specific time.
     * Uses binary search to find the candle at or immediately before the time.
     */
    getPrice(symbol: string, time: number): EnginePrice | null {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return null;

        // Try timeframes in order of granularity. 
        // If we are looking for a price at a specific time, we prefer the highest precision 
        // available for THAT specific time.
        const priorities: Timeframe[] = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w'];

        for (const tf of priorities) {
            const candles = tfMap.get(tf);
            if (!candles || candles.length === 0) continue;

            // Optional: If the time is way before the first candle in this TF, skip it.
            // This allows falling back to a TF that might have deeper history.
            if (time < candles[0].time) continue;

            const candle = this.findCandleAtOrBefore(candles, time);
            if (candle) {
                return {
                    price: candle.close,
                    open: candle.open,
                    high: candle.high,
                    low: candle.low,
                    close: candle.close,
                    time: candle.time
                };
            }
        }

        return null;
    }

    /**
     * Returns the next valid timestamp after the current time found in the master symbol's data.
     * Used to skip gaps in replay.
     */
    getNextValidTime(currentTime: number): number | null {
        if (!this.masterSymbol) return null;
        const tfMap = this.data.get(this.masterSymbol);
        if (!tfMap) return null;

        // cascading: check all available timeframes for the *nearest* next time
        // This prevents skipping huge gaps if 1m data is missing but 4h data exists.
        let nearestNextTime: number | null = null;

        for (const [tf, candles] of tfMap.entries()) {
            // Optimization: Binary Search for insertion point
            let low = 0;
            let high = candles.length - 1;
            let nextIdx = -1;

            while (low <= high) {
                const mid = Math.floor((low + high) / 2);
                if (candles[mid].time > currentTime) {
                    nextIdx = mid;
                    high = mid - 1;
                } else {
                    low = mid + 1;
                }
            }

            if (nextIdx !== -1) {
                const textTime = candles[nextIdx].time;
                if (nearestNextTime === null || textTime < nearestNextTime) {
                    nearestNextTime = textTime;
                }
            }
        }

        return nearestNextTime;
    }

    /**
     * Efficiently slices history for replay.
     */
    getVisibleHistory(symbol: string, timeframe: Timeframe, time: number): Candle[] {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return [];
        const candles = tfMap.get(timeframe);
        if (!candles || candles.length === 0) return [];

        // Optimization: If the requested time is older than our oldest candle, 
        // we don't have this history in memory. Return empty (or DB would handle it if we had fallback).
        // Since this engine is memory-only for immediate replay/charting, return empty.
        if (time < candles[0].time) {
            return [];
        }

        // Find index of the candle at or before 'time'
        // We want all candles UP TO this time.
        // Binary search upper bound.
        let low = 0;
        let high = candles.length - 1;
        let splitIdx = -1;

        while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            if (candles[mid].time <= time) {
                splitIdx = mid;
                low = mid + 1; // Look for a later valid one
            } else {
                high = mid - 1;
            }
        }

        if (splitIdx === -1) return [];

        // Return slice up to match
        const result = candles.slice(0, splitIdx + 1);

        // INTRA-CANDLE FORMING LOGIC:
        // If the last candle includes the current 'time', it implies we are mid-way 
        // through that period. The DB candle has the *final* OHLC. We must masking it 
        // with the partial OHLC derived from lower-timeframe data (1m) if available.
        const lastCandle = result[result.length - 1];
        if (lastCandle && time < lastCandle.time + this.getDuration(timeframe)) {
            // Updated to use CandleBuilder (Separation of Concerns)
            const partial = CandleBuilder.synthesizeTip(symbol, timeframe, lastCandle, time, this.data.get(symbol) || new Map());
            if (partial) {
                result[result.length - 1] = partial;
            }
        }

        return result;
    }

    private getDuration(tf: Timeframe): number {
        const SECONDS: Record<string, number> = {
            '1m': 60, '5m': 300, '15m': 900, '30m': 1800,
            '1h': 3600, '4h': 14400, '1d': 86400, '1w': 604800
        };
        return SECONDS[tf] || 60;
    }

    // synthesizeTip removed - logic moved to CandleBuilder.ts

    getFirstAvailableTime(symbol: string): number | null {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return null;
        let first: number | null = null;
        for (const candles of tfMap.values()) {
            if (candles.length > 0) {
                if (first === null || candles[0].time < first) first = candles[0].time;
            }
        }
        return first;
    }

    getLatestAvailableTime(symbol: string): number | null {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return null;
        let latest: number | null = null;
        for (const candles of tfMap.values()) {
            if (candles.length > 0) {
                const candleTime = candles[candles.length - 1].time;
                if (latest === null || candleTime > latest) latest = candleTime;
            }
        }
        return latest;
    }

    private getBestTimeframe(symbol: string): Timeframe | null {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return null;
        // Priority: 1m -> 5m -> 15m etc.
        const priorities: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d'];
        for (const tf of priorities) {
            const candles = tfMap.get(tf);
            if (candles && candles.length > 0) return tf;
        }
        return null;
    }

    private findCandleAtOrBefore(candles: Candle[], time: number): Candle | null {
        let low = 0;
        let high = candles.length - 1;
        let bestMatchIdx = -1;

        while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            if (candles[mid].time === time) {
                bestMatchIdx = mid;
                break;
            } else if (candles[mid].time < time) {
                bestMatchIdx = mid;
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }

        return bestMatchIdx !== -1 ? candles[bestMatchIdx] : null;
    }

    // =========================================================================
    // Phase 11: Optimized Accessors (Severing Triple State)
    // =========================================================================

    getDataLength(symbol: string, timeframe: Timeframe): number {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return 0;
        const candles = tfMap.get(timeframe);
        return candles ? candles.length : 0;
    }

    getCandleByIndex(symbol: string, timeframe: Timeframe, index: number): Candle | null {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return null;
        const candles = tfMap.get(timeframe);
        if (!candles || index < 0 || index >= candles.length) return null;
        return candles[index];
    }

    getDataIndex(symbol: string, timeframe: Timeframe, time: number): number {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return -1;
        const candles = tfMap.get(timeframe);
        if (!candles || candles.length === 0) return -1;

        // Binary search for exact match
        let low = 0;
        let high = candles.length - 1;

        while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            if (candles[mid].time === time) {
                return mid;
            } else if (candles[mid].time < time) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }

        return -1;
    }

    getAllData(symbol: string, timeframe: Timeframe): Candle[] {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return [];
        return tfMap.get(timeframe) || [];
    }
}
