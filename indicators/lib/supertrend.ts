import { calculateATR } from './atr';

export interface SupertrendResult {
    upperBand: number[];
    lowerBand: number[];
    supertrend: number[];
    direction: number[]; // 1 for Up (Green), -1 for Down (Red)
}

/**
 * Calculates Supertrend
 * @param high High prices
 * @param low Low prices
 * @param close Close prices
 * @param factor Multiplier for ATR (usually 3.0)
 * @param period ATR Period (usually 10)
 */
export function calculateSupertrend(
    high: number[],
    low: number[],
    close: number[],
    factor: number = 3,
    period: number = 10
): SupertrendResult {
    const length = high.length;
    const atr = calculateATR(high, low, close, period);

    const upperBandBasic = new Array(length).fill(NaN);
    const lowerBandBasic = new Array(length).fill(NaN);
    const upperBand = new Array(length).fill(NaN);
    const lowerBand = new Array(length).fill(NaN);
    const supertrend = new Array(length).fill(NaN);
    const direction = new Array(length).fill(NaN); // 1 = Uptrend, -1 = Downtrend

    // Need enough data
    if (length < period) {
        return { upperBand, lowerBand, supertrend, direction };
    }

    // Initialize logic
    for (let i = period; i < length; i++) {
        if (isNaN(atr[i])) continue;

        const hl2 = (high[i] + low[i]) / 2;

        // Basic Bands
        upperBandBasic[i] = hl2 + (factor * atr[i]);
        lowerBandBasic[i] = hl2 - (factor * atr[i]);

        // Final Upper Band
        if (i > 0 && !isNaN(upperBand[i - 1]) && !isNaN(close[i - 1])) {
            if (upperBandBasic[i] < upperBand[i - 1] || close[i - 1] > upperBand[i - 1]) {
                upperBand[i] = upperBandBasic[i];
            } else {
                upperBand[i] = upperBand[i - 1];
            }
        } else {
            upperBand[i] = upperBandBasic[i];
        }

        // Final Lower Band
        if (i > 0 && !isNaN(lowerBand[i - 1]) && !isNaN(close[i - 1])) {
            if (lowerBandBasic[i] > lowerBand[i - 1] || close[i - 1] < lowerBand[i - 1]) {
                lowerBand[i] = lowerBandBasic[i];
            } else {
                lowerBand[i] = lowerBand[i - 1];
            }
        } else {
            lowerBand[i] = lowerBandBasic[i];
        }

        // Trend Direction
        // Init direction (usually 1)
        if (i === period) {
            direction[i] = 1;
            supertrend[i] = lowerBand[i];
        } else {
            let prevDir = direction[i - 1];

            if (isNaN(prevDir)) prevDir = 1; // Default to Up

            if (prevDir === 1) { // Was Uptrend
                if (close[i] < lowerBand[i - 1]) {
                    direction[i] = -1; // Switch to Downtrend
                } else {
                    direction[i] = 1; // Stay Uptrend
                }
            } else { // Was Downtrend
                if (close[i] > upperBand[i - 1]) {
                    direction[i] = 1; // Switch to Uptrend
                } else {
                    direction[i] = -1; // Stay Downtrend
                }
            }

            // Assign Supertrend Value
            if (direction[i] === 1) {
                supertrend[i] = lowerBand[i];
            } else {
                supertrend[i] = upperBand[i];
            }
        }
    }

    return {
        upperBand,
        lowerBand,
        supertrend,
        direction
    };
}
