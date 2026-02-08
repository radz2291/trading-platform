/**
 * Calculates Wilder's Smoothing (RMA)
 * Used for ATR and Supertrend to match TradingView/PineScript standard.
 * Formula: RMA[i] = alpha * src[i] + (1 - alpha) * RMA[i-1]
 * where alpha = 1 / length
 */
export function calculateRMA(values: number[], period: number): number[] {
    const rma = new Array(values.length).fill(NaN);
    const alpha = 1 / period;

    // Initial SMA for the first valid value
    let sum = 0;
    for (let i = 0; i < period; i++) {
        sum += values[i];
    }
    rma[period - 1] = sum / period;

    // RMA calculation
    for (let i = period; i < values.length; i++) {
        rma[i] = alpha * values[i] + (1 - alpha) * rma[i - 1];
    }

    return rma;
}

/**
 * Calculates True Range (TR)
 * TR = Max(High - Low, Abs(High - PrevClose), Abs(Low - PrevClose))
 */
export function calculateTrueRange(high: number[], low: number[], close: number[]): number[] {
    const tr = new Array(high.length).fill(NaN);

    // First value is typically High - Low as there is no PrevClose
    if (high.length > 0) {
        tr[0] = high[0] - low[0];
    }

    for (let i = 1; i < high.length; i++) {
        const hl = high[i] - low[i];
        const hpc = Math.abs(high[i] - close[i - 1]);
        const lpc = Math.abs(low[i] - close[i - 1]);
        tr[i] = Math.max(hl, hpc, lpc);
    }

    return tr;
}

/**
 * Calculates Average True Range (ATR)
 * Uses Wilder's Smoothing (RMA) on the True Range series.
 */
export function calculateATR(high: number[], low: number[], close: number[], period: number): number[] {
    const tr = calculateTrueRange(high, low, close);
    return calculateRMA(tr, period);
}
