
/**
 * Calculates Relative Strength Index (RSI)
 * @param values Array of numbers (usually close prices)
 * @param period RSI period (default 14)
 * @returns Array of RSI values
 */
export function calculateRSI(values: number[], period: number = 14): number[] {
    const rsi = new Array(values.length).fill(NaN);

    if (values.length < period + 1) return rsi;

    const gains: number[] = new Array(values.length).fill(0);
    const losses: number[] = new Array(values.length).fill(0);

    // Calculate changes
    for (let i = 1; i < values.length; i++) {
        const change = values[i] - values[i - 1];
        if (change > 0) {
            gains[i] = change;
        } else {
            losses[i] = Math.abs(change);
        }
    }

    // Initial Average
    let avgGain = 0;
    let avgLoss = 0;
    for (let i = 1; i <= period; i++) {
        avgGain += gains[i];
        avgLoss += losses[i];
    }
    avgGain /= period;
    avgLoss /= period;

    // Function to calculate RSI from averages
    const calc = (g: number, l: number) => {
        if (l === 0) return 100;
        const rs = g / l;
        return 100 - (100 / (1 + rs));
    };

    rsi[period] = calc(avgGain, avgLoss);

    // Smoothed Averages (Wilder's Smoothing)
    for (let i = period + 1; i < values.length; i++) {
        avgGain = ((avgGain * (period - 1)) + gains[i]) / period;
        avgLoss = ((avgLoss * (period - 1)) + losses[i]) / period;
        rsi[i] = calc(avgGain, avgLoss);
    }

    return rsi;
}
