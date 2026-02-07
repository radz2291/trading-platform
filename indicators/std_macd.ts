import { IndicatorPlugin, LineStyle } from '../types/Indicator';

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
        {
            id: 'macdStyle',
            label: 'MACD Style',
            type: 'style',
            defaultValue: { color: '#2962FF', lineWidth: 1, lineStyle: LineStyle.Solid }
        },
        {
            id: 'signalStyle',
            label: 'Signal Style',
            type: 'style',
            defaultValue: { color: '#FF6D00', lineWidth: 1, lineStyle: LineStyle.Solid }
        },
        { id: 'col_up', label: 'Hist Up', type: 'color', defaultValue: '#26A69A' },
        { id: 'col_down', label: 'Hist Down', type: 'color', defaultValue: '#EF5350' }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const fastLen = ctx.inputs['fastLen'] || 12;
        const slowLen = ctx.inputs['slowLen'] || 26;
        const sigLen = ctx.inputs['sigLen'] || 9;
        const source = ctx.inputs['source'] || 'close';
        const macdStyle = ctx.inputs['macdStyle'] || { color: '#2962FF', lineWidth: 1, lineStyle: LineStyle.Solid };
        const signalStyle = ctx.inputs['signalStyle'] || { color: '#FF6D00', lineWidth: 1, lineStyle: LineStyle.Solid };
        const colUp = ctx.inputs['col_up'] || '#26A69A';
        const colDown = ctx.inputs['col_down'] || '#EF5350';

        const data = ctx.mainSeries.map(d => (d as any)[source]);

        const fastEma = ctx.utils.ema(data, fastLen);
        const slowEma = ctx.utils.ema(data, slowLen);

        const macdLine = fastEma.map((f, i) => f - slowEma[i]);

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
            { type: 'line', title: 'MACD', style: macdStyle, series: macdSeries },
            { type: 'line', title: 'Signal', style: signalStyle, series: signalSeries }
        ];
    }
};

export default MACD;
