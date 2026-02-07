import { IndicatorPlugin } from '../types/Indicator';

const MACD: IndicatorPlugin = {
    metadata: {
        id: 'std-macd',
        name: 'MACD',
        description: 'Moving Average Convergence Divergence',
        group: 'Oscillator',
        version: '1.0.0',
        defaultPane: 'separate'
    },
    inputSchema: [
        { id: 'fastLen', label: 'Fast Length', type: 'number', defaultValue: 12, min: 1 },
        { id: 'slowLen', label: 'Slow Length', type: 'number', defaultValue: 26, min: 1 },
        { id: 'sigLen', label: 'Signal Length', type: 'number', defaultValue: 9, min: 1 },
        { id: 'source', label: 'Source', type: 'source', defaultValue: 'close' },
        { id: 'col_macd', label: 'MACD Color', type: 'color', defaultValue: '#2962FF' },
        { id: 'col_signal', label: 'Signal Color', type: 'color', defaultValue: '#FF6D00' },
        { id: 'col_up', label: 'Hist Up', type: 'color', defaultValue: '#26A69A' },
        { id: 'col_down', label: 'Hist Down', type: 'color', defaultValue: '#EF5350' }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const fastLen = ctx.inputs['fastLen'] || 12;
        const slowLen = ctx.inputs['slowLen'] || 26;
        const sigLen = ctx.inputs['sigLen'] || 9;
        const source = ctx.inputs['source'] || 'close';
        const colMacd = ctx.inputs['col_macd'] || '#2962FF';
        const colSignal = ctx.inputs['col_signal'] || '#FF6D00';
        const colUp = ctx.inputs['col_up'] || '#26A69A';
        const colDown = ctx.inputs['col_down'] || '#EF5350';

        const data = ctx.mainSeries.map(d => d[source]);

        const fastEma = ctx.utils.ema(data, fastLen);
        const slowEma = ctx.utils.ema(data, slowLen);

        const macdLine = fastEma.map((f, i) => f - slowEma[i]);

        // Signal Line is EMA of MACD Line
        // macdLine has NaNs at start? No, utils.ema fills with NaN? 
        // utils.ema returns result[0] = data[0]. It propagates valid values. 
        // But slowEma will be valid later than fastEma?
        // Actually my EMA calc starts immediately.

        const signalLine = ctx.utils.ema(macdLine, sigLen);
        const histogram = macdLine.map((m, i) => m - signalLine[i]);

        const timeSeries = ctx.mainSeries.map(d => d.time);

        const macdSeries = timeSeries.map((t, i) => ({ time: t, value: macdLine[i] })).filter(d => !isNaN(d.value));
        const signalSeries = timeSeries.map((t, i) => ({ time: t, value: signalLine[i] })).filter(d => !isNaN(d.value));

        // Histogram with colors
        const histSeries = timeSeries.map((t, i) => {
            const val = histogram[i];
            if (isNaN(val)) return null;
            return {
                time: t,
                value: val,
                color: val >= 0 ? colUp : colDown
            };
        }).filter(d => d !== null) as any[];

        return [
            { type: 'histogram', title: 'Histogram', series: histSeries },
            { type: 'line', title: 'MACD', color: colMacd, series: macdSeries },
            { type: 'line', title: 'Signal', color: colSignal, series: signalSeries }
        ];
    }
};

export default MACD;
