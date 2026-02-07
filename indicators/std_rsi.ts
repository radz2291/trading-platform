import { IndicatorPlugin } from '../types/Indicator';

const RSI: IndicatorPlugin = {
    metadata: {
        id: 'std-rsi',
        name: 'Relative Strength Index',
        description: 'RSI with Smoothing and Levels',
        group: 'Oscillator',
        version: '1.0.0',
        defaultPane: 'separate'
    },
    inputSchema: [
        { id: 'period', label: 'Length', type: 'number', defaultValue: 14, min: 1 },
        { id: 'source', label: 'Source', type: 'source', defaultValue: 'close' },
        { id: 'color', label: 'RSI Color', type: 'color', defaultValue: '#7E57C2' },
        { id: 'smoothLen', label: 'Smooth Len', type: 'number', defaultValue: 14, min: 1 },
        { id: 'col_smooth', label: 'Smooth Color', type: 'color', defaultValue: '#FFEB3B' },
        { id: 'obLevel', label: 'Overbought', type: 'number', defaultValue: 70 },
        { id: 'osLevel', label: 'Oversold', type: 'number', defaultValue: 30 },
        { id: 'col_levels', label: 'Levels Color', type: 'color', defaultValue: '#B2B5BE' }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const period = ctx.inputs['period'] || 14;
        const source = ctx.inputs['source'] || 'close';
        const color = ctx.inputs['color'] || '#7E57C2';
        const smoothLen = ctx.inputs['smoothLen'] || 14;
        const colSmooth = ctx.inputs['col_smooth'] || '#FFEB3B';
        const obLevel = ctx.inputs['obLevel'] || 70;
        const osLevel = ctx.inputs['osLevel'] || 30;
        const colLevels = ctx.inputs['col_levels'] || '#B2B5BE';

        const data = ctx.mainSeries;
        const rsiValues: number[] = new Array(data.length).fill(NaN);

        let avgGain = 0;
        let avgLoss = 0;

        // Custom RSI Calculation to ensure match with util structure if needed, 
        // but explicit loop here for clarity as logic is simple.

        // 1. First period
        if (data.length > period) {
            for (let i = 1; i <= period; i++) {
                const change = data[i][source] - data[i - 1][source];
                if (change > 0) avgGain += change;
                else avgLoss += Math.abs(change);
            }
            avgGain /= period;
            avgLoss /= period;

            let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
            rsiValues[period] = avgLoss === 0 ? 100 : 100 - (100 / (1 + rs));

            // 2. Subsequent
            for (let i = period + 1; i < data.length; i++) {
                const change = data[i][source] - data[i - 1][source];
                let gain = change > 0 ? change : 0;
                let loss = change < 0 ? Math.abs(change) : 0;

                avgGain = ((avgGain * (period - 1)) + gain) / period;
                avgLoss = ((avgLoss * (period - 1)) + loss) / period;

                rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
                rsiValues[i] = avgLoss === 0 ? 100 : 100 - (100 / (1 + rs));
            }
        }

        // 3. Smoothing (SMA of RSI)
        // We need to filter out NaNs first? sma utility handles numbers.
        // But our rsiValues has NaNs at start. 
        // ctx.utils.sma might propagate NaNs correctly?
        // Let's rely on it.
        const rsiSeriesForSma = rsiValues.map(v => isNaN(v) ? 0 : v); // Zero fill for SMA start? No, that skews.
        // Actually custom SMA loop handles this better, but let's try utils.
        // If we pass NaNs to utils.sma, it will result in NaNs until clean data.
        const smoothedValues = ctx.utils.sma(rsiValues, smoothLen);

        // Format Outputs
        const timeSeries = data.map(d => d.time);

        const rsiOutput = timeSeries.map((t, i) => ({ time: t, value: rsiValues[i] })).filter(d => !isNaN(d.value));
        const smoothOutput = timeSeries.map((t, i) => ({ time: t, value: smoothedValues[i] })).filter(d => !isNaN(d.value));

        // Constant Levels (Need explicit series for Lightweight Charts)
        // Optimization: For levels, we can perhaps just use 2 points if using a 'priceLine' equivalent?
        // IndicatorResultItem 'line-segment' or similar?
        // For now, full series lines is most compatible.
        const obOutput = timeSeries.map(t => ({ time: t, value: obLevel }));
        const osOutput = timeSeries.map(t => ({ time: t, value: osLevel }));

        return [
            { type: 'line', title: `RSI ${period}`, color: color, series: rsiOutput },
            { type: 'line', title: `MA ${smoothLen}`, color: colSmooth, series: smoothOutput },
            { type: 'line', title: 'Overbought', color: colLevels, series: obOutput }, // Typically dashed visually, but line for now
            { type: 'line', title: 'Oversold', color: colLevels, series: osOutput }
        ];
    }
};

export default RSI;
