
import { Candle, Timeframe, EnginePrice } from '../../types';

export type { EnginePrice } from '../../types';

export class MarketEngine {
    private data: Map<string, Map<Timeframe, Candle[]>> = new Map();
    private masterSymbol: string | null = null;

    loadData(symbol: string, timeframe: Timeframe, candles: Candle[]) {
        if (!this.data.has(symbol)) {
            this.data.set(symbol, new Map());
        }
        // Ensure sorted by time
        const sorted = [...candles].sort((a, b) => a.time - b.time);
        this.data.get(symbol)!.set(timeframe, sorted);
    }

    setMasterSymbol(symbol: string) {
        this.masterSymbol = symbol;
    }

    /**
     * Returns the price (close) of a symbol at a specific time.
     * Uses binary search to find the candle at or immediately before the time.
     */
    getPrice(symbol: string, time: number): EnginePrice | null {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return null;

        // Use lowest timeframe for best granularity (e.g. 1m) or fallback
        const timeframe = this.getBestTimeframe(symbol);
        if (!timeframe) return null;

        const candles = tfMap.get(timeframe)!;
        const candle = this.findCandleAtOrBefore(candles, time);

        if (!candle) return null;

        return {
            price: candle.close,
            open: candle.open,
            high: candle.high,
            low: candle.low,
            close: candle.close,
            time: candle.time // Return the actual candle time
        };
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
        if (!candles) return [];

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
            const partial = this.synthesizeTip(symbol, timeframe, lastCandle, time);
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

    private synthesizeTip(symbol: string, targetTf: Timeframe, dbCandle: Candle, time: number): Candle | null {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return null;

        // FIXED LOGIC (Commit d64cecf7 Inspiration):
        // Prioritize Largest Available Chunks (e.g. build 4H from 1H, not 1m).
        // This reduces variance and improves stability.
        // We define the hierarchy explicitly.
        const hierarchy: Timeframe[] = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w'];

        // Find index of targetTf
        const targetIdx = hierarchy.indexOf(targetTf);
        if (targetIdx <= 0) return null; // Can't synthesize 1m (lowest level)

        // Slice hierarchy to get possible sub-timeframes (everything smaller than target)
        // Then REVERSE to check Largest -> Smallest (e.g. for 4h: check 1h, then 30m, then 15m...)
        const subTimeframes = hierarchy.slice(0, targetIdx).reverse();

        let sourceCandles: Candle[] | null = null;

        for (const subTf of subTimeframes) {
            const candles = tfMap.get(subTf);
            if (candles && candles.length > 0) {
                // Found the largest available chunk! Use this.
                sourceCandles = candles;
                break;
            }
        }

        if (!sourceCandles) return null; // No granular data found at all

        // Find range: [CandleStart, CurrentTime]
        const startTime = dbCandle.time;
        // Optimization: Binary search for start index
        let startIdx = -1;
        let low = 0, high = sourceCandles.length - 1;

        while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            if (sourceCandles[mid].time >= startTime) {
                startIdx = mid;
                high = mid - 1;
            } else {
                low = mid + 1;
            }
        }

        if (startIdx === -1) return null; // No source data in this range

        // Aggregate
        let open = sourceCandles[startIdx].open;
        let highPx = -Infinity;
        let lowPx = Infinity;
        let close = sourceCandles[startIdx].close;
        let foundData = false;

        for (let i = startIdx; i < sourceCandles.length; i++) {
            const c = sourceCandles[i];
            if (c.time > time) break; // Don't go past current replay time

            if (c.high > highPx) highPx = c.high;
            if (c.low < lowPx) lowPx = c.low;
            close = c.close; // Latest close
            foundData = true;
        }

        if (!foundData) return null;

        return {
            time: dbCandle.time,
            open: dbCandle.open,
            high: Math.max(dbCandle.open, highPx), // Ensure High is at least Open
            low: Math.min(dbCandle.open, lowPx),   // Ensure Low is at most Open
            close: close,
            volume: dbCandle.volume // Partial volume logic omitted for simplicity
        };
    }

    getFirstAvailableTime(symbol: string): number | null {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return null;
        const timeframe = this.getBestTimeframe(symbol);
        if (!timeframe) return null;
        const candles = tfMap.get(timeframe);
        return candles && candles.length > 0 ? candles[0].time : null;
    }

    getLatestAvailableTime(symbol: string): number | null {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return null;
        const timeframe = this.getBestTimeframe(symbol);
        if (!timeframe) return null;
        const candles = tfMap.get(timeframe);
        return candles && candles.length > 0 ? candles[candles.length - 1].time : null;
    }

    private getBestTimeframe(symbol: string): Timeframe | null {
        const tfMap = this.data.get(symbol);
        if (!tfMap) return null;
        // Priority: 1m -> 5m -> 15m etc.
        const priorities: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d'];
        for (const tf of priorities) {
            if (tfMap.has(tf)) return tf;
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
