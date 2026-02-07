
/**
 * Calculates Simple Moving Average (SMA)
 * @param values Array of numbers (price/volume)
 * @param period Lookback period
 * @returns Array of SMA values (same length as input, filled with NaN for initial period)
 */
export function calculateSMA(values: number[], period: number): number[] {
    const sma = new Array(values.length).fill(NaN);
    let sum = 0;

    for (let i = 0; i < values.length; i++) {
        sum += values[i];
        if (i >= period) {
            sum -= values[i - period];
        }
        if (i >= period - 1) {
            sma[i] = sum / period;
        }
    }
    return sma;
}

/**
 * Calculates Exponential Moving Average (EMA)
 * @param values Array of numbers
 * @param period Lookback period
 * @returns Array of EMA values
 */
export function calculateEMA(values: number[], period: number): number[] {
    const ema = new Array(values.length).fill(NaN);
    const k = 2 / (period + 1);

    // Initial SMA
    let sum = 0;
    for (let i = 0; i < period; i++) {
        sum += values[i];
    }
    ema[period - 1] = sum / period;

    // EMA calculation
    for (let i = period; i < values.length; i++) {
        ema[i] = values[i] * k + ema[i - 1] * (1 - k);
    }

    return ema;
}

/**
 * Calculates Standard Deviation
 * @param values Array of numbers
 * @param period Lookback period
 * @returns Array of StdDev values
 */
export function calculateStdDev(values: number[], period: number): number[] {
    const stdDev = new Array(values.length).fill(NaN);
    const sma = calculateSMA(values, period);

    for (let i = period - 1; i < values.length; i++) {
        let sumSqDiff = 0;
        for (let j = 0; j < period; j++) {
            const val = values[i - j];
            const avg = sma[i];
            sumSqDiff += Math.pow(val - avg, 2);
        }
        stdDev[i] = Math.sqrt(sumSqDiff / period);
    }
    return stdDev;
}
