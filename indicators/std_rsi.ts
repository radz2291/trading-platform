import { IndicatorPlugin, LineStyle } from '../types/Indicator';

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
        {
            id: 'rsiStyle',
            label: 'RSI Style',
            type: 'style',
            defaultValue: { color: '#7E57C2', lineWidth: 1, lineStyle: LineStyle.Solid }
        },
        { id: 'smoothLen', label: 'Smooth Len', type: 'number', defaultValue: 14, min: 1 },
        {
            id: 'smoothStyle',
            label: 'Smooth Style',
            type: 'style',
            defaultValue: { color: '#FFEB3B', lineWidth: 1, lineStyle: LineStyle.Solid }
        },
        { id: 'obLevel', label: 'Overbought', type: 'number', defaultValue: 70 },
        { id: 'osLevel', label: 'Oversold', type: 'number', defaultValue: 30 },
        {
            id: 'levelStyle',
            label: 'Levels Style',
            type: 'style',
            defaultValue: { color: '#B2B5BE', lineWidth: 1, lineStyle: LineStyle.Dashed }
        }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const period = ctx.inputs['period'] || 14;
        const source = ctx.inputs['source'] || 'close';
        const rsiStyle = ctx.inputs['rsiStyle'] || { color: '#7E57C2', lineWidth: 1, lineStyle: LineStyle.Solid };
        const smoothLen = ctx.inputs['smoothLen'] || 14;
        const smoothStyle = ctx.inputs['smoothStyle'] || { color: '#FFEB3B', lineWidth: 1, lineStyle: LineStyle.Solid };
        const obLevel = ctx.inputs['obLevel'] || 70;
        const osLevel = ctx.inputs['osLevel'] || 30;
        const levelStyle = ctx.inputs['levelStyle'] || { color: '#B2B5BE', lineWidth: 1, lineStyle: LineStyle.Dashed };

        const data = ctx.mainSeries;
        const rsiValues: number[] = new Array(data.length).fill(NaN);

        let avgGain = 0;
        let avgLoss = 0;

        // Custom RSI Calculation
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

        // Smoothing
        const rsiSeriesForSma = rsiValues.map(v => isNaN(v) ? 0 : v);
        const smoothedValues = ctx.utils.sma(rsiValues, smoothLen);

        const timeSeries = data.map(d => d.time);

        const rsiOutput = timeSeries.map((t, i) => ({ time: t, value: rsiValues[i] })).filter(d => !isNaN(d.value));
        const smoothOutput = timeSeries.map((t, i) => ({ time: t, value: smoothedValues[i] })).filter(d => !isNaN(d.value));
        const obOutput = timeSeries.map(t => ({ time: t, value: obLevel }));
        const osOutput = timeSeries.map(t => ({ time: t, value: osLevel }));

        return [
            { type: 'line', title: `RSI ${period}`, style: rsiStyle, series: rsiOutput },
            { type: 'line', title: `MA ${smoothLen}`, style: smoothStyle, series: smoothOutput },
            { type: 'line', title: 'Overbought', style: levelStyle, series: obOutput },
            { type: 'line', title: 'Oversold', style: levelStyle, series: osOutput }
        ];
    }
};

export default RSI;
