
import { Candle, Timeframe } from '../../types';

export class CandleBuilder {

    /**
     * Synthesizes the shape of a higher-timeframe candle (Tip) at a specific point in time
     * by looking at lower-timeframe data available up to that moment.
     * 
     * @param symbol Symbol identifier
     * @param targetTf The timeframe we are simulating (e.g. '1h')
     * @param dbCandle The completed candle from the database/file for this period
     * @param time The current replay timestamp
     * @param dataMap A map of all available data for this symbol [timeframe -> candles[]]
     */
    static synthesizeTip(
        symbol: string,
        targetTf: Timeframe,
        dbCandle: Candle,
        time: number,
        dataMap: Map<Timeframe, Candle[]>
    ): Candle | null {

        // Logic extracted from MarketEngine.ts

        // Prioritize Largest Available Chunks (e.g. build 4H from 1H, not 1m).
        const hierarchy: Timeframe[] = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w'];

        // Find index of targetTf
        const targetIdx = hierarchy.indexOf(targetTf);
        if (targetIdx <= 0) return null; // Can't synthesize 1m (lowest level)

        // Slice hierarchy to get possible sub-timeframes (everything smaller than target)
        // Then REVERSE to check Largest -> Smallest (e.g. for 4h: check 1h, then 30m, then 15m...)
        const subTimeframes = hierarchy.slice(0, targetIdx).reverse();

        let sourceCandles: Candle[] | null = null;

        for (const subTf of subTimeframes) {
            const candles = dataMap.get(subTf);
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
}
