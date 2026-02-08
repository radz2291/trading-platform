export enum VolumeColor {
    ClimaxChurn = '#32CD32', // LimeGreen
    ClimaxLow = '#FF0000',   // Red
    HighChurn = '#FF8C00',   // DarkOrange
    ClimaxHigh = '#0000CD',  // MediumBlue
    LowVolume = '#EE82EE',   // Violet/PurpleShade
    Neutral = '#E6E6FA'      // LightLavender
}

export interface BetterVolumeResult {
    volume: number[];
    colors: string[];
    ma: number[];
}

/**
 * Calculates Better Volume Logic
 * 1:1 Port from PineScript v5
 */
export function calculateBetterVolume(
    close: number[],
    high: number[],
    low: number[],
    volume: number[],
    lookback: number = 20,
    maPeriod: number = 14
): BetterVolumeResult {
    const length = close.length;
    const colors: string[] = new Array(length).fill(VolumeColor.Neutral);

    // Value2 = Volume * Range
    const value2: number[] = new Array(length).fill(0);
    // Value3 = Volume / Range
    const value3: number[] = new Array(length).fill(0);

    // Calculate basic values
    for (let i = 0; i < length; i++) {
        const range = high[i] - low[i];
        value2[i] = volume[i] * range;
        value3[i] = range !== 0 ? volume[i] / range : 0;
    }

    // Main Loop
    for (let i = lookback; i < length; i++) {
        // Highest Value2 in Lookback
        let hiValue2 = -Infinity;
        for (let j = 0; j < lookback; j++) {
            if (value2[i - j] > hiValue2) hiValue2 = value2[i - j];
        }

        // Highest Value3 in Lookback
        let hiValue3 = -Infinity;
        for (let j = 0; j < lookback; j++) {
            if (value3[i - j] > hiValue3) hiValue3 = value3[i - j];
        }

        // Lowest Volume in 20 bars (Fixed in PineScript source)
        let volLowest = Infinity;
        for (let j = 0; j < 20; j++) {
            if (volume[i - j] < volLowest) volLowest = volume[i - j];
        }

        // Logic 1:1 Mapping
        const isClimaxChurn = (value2[i] === hiValue2) && (value3[i] === hiValue3);
        const isClimaxLow = (value2[i] === hiValue2) && (close[i] <= (high[i] + low[i]) / 2);
        const isHighChurn = (value3[i] === hiValue3);
        const isClimaxHigh = (value2[i] === hiValue2) && (close[i] > (high[i] + low[i]) / 2);
        const isLowVolume = (volume[i] === volLowest);

        if (isClimaxChurn) {
            colors[i] = VolumeColor.ClimaxChurn;
        } else if (isClimaxLow) {
            colors[i] = VolumeColor.ClimaxLow;
        } else if (isHighChurn) {
            colors[i] = VolumeColor.HighChurn;
        } else if (isClimaxHigh) {
            colors[i] = VolumeColor.ClimaxHigh;
        } else if (isLowVolume) {
            colors[i] = VolumeColor.LowVolume;
        } else {
            colors[i] = VolumeColor.Neutral;
        }
    }

    // Calculate MA
    // Using simple SMA for volume as per Pine: ta.sma(volume, MAPeriod)
    const ma = new Array(length).fill(NaN);
    let sum = 0;
    for (let i = 0; i < length; i++) {
        sum += volume[i];
        if (i >= maPeriod) sum -= volume[i - maPeriod];
        if (i >= maPeriod - 1) ma[i] = sum / maPeriod;
    }

    return { volume, colors, ma };
}
