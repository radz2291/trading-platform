import { IndicatorPlugin, LineStyle } from '../types/Indicator';

const BollingerBands: IndicatorPlugin = {
    metadata: {
        id: 'std-bb',
        name: 'Bollinger Bands',
        description: 'Bollinger Bands',
        group: 'Overlay',
        version: '1.0.0',
        defaultPane: 'overlay'
    },
    inputSchema: [
        { id: 'period', label: 'Length', type: 'number', defaultValue: 20, min: 1 },
        { id: 'mult', label: 'Multiplier', type: 'number', defaultValue: 2.0 },
        { id: 'source', label: 'Source', type: 'source', defaultValue: 'close' },
        {
            id: 'basisStyle',
            label: 'Basis Style',
            type: 'style',
            defaultValue: { color: '#FF6D00', lineWidth: 1, lineStyle: LineStyle.Solid }
        },
        {
            id: 'upperStyle',
            label: 'Upper Style',
            type: 'style',
            defaultValue: { color: '#2962FF', lineWidth: 1, lineStyle: LineStyle.Solid }
        },
        {
            id: 'lowerStyle',
            label: 'Lower Style',
            type: 'style',
            defaultValue: { color: '#2962FF', lineWidth: 1, lineStyle: LineStyle.Solid }
        }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const period = ctx.inputs['period'] || 20;
        const mult = ctx.inputs['mult'] || 2.0;
        const source = ctx.inputs['source'] || 'close';
        const basisStyle = ctx.inputs['basisStyle'] || { color: '#FF6D00', lineWidth: 1, lineStyle: LineStyle.Solid };
        const upperStyle = ctx.inputs['upperStyle'] || { color: '#2962FF', lineWidth: 1, lineStyle: LineStyle.Solid };
        const lowerStyle = ctx.inputs['lowerStyle'] || { color: '#2962FF', lineWidth: 1, lineStyle: LineStyle.Solid };

        const data = ctx.mainSeries.map(d => (d as any)[source]);
        const basis = ctx.utils.sma(data, period);
        // StdDev might be missing in partial utils, so fallback or explicit check
        const stdDev = ctx.utils.stddev ? ctx.utils.stddev(data, period) : new Array(data.length).fill(0);

        const upper = basis.map((b, i) => b + (stdDev[i] * mult));
        const lower = basis.map((b, i) => b - (stdDev[i] * mult));

        const timeSeries = ctx.mainSeries.map(d => d.time);

        const formatSeries = (vals: number[]) =>
            timeSeries.map((t, i) => ({ time: t, value: vals[i] })).filter(d => !isNaN(d.value));

        return [
            { type: 'line', title: 'Upper', style: upperStyle, series: formatSeries(upper) },
            { type: 'line', title: 'Basis', style: basisStyle, series: formatSeries(basis) },
            { type: 'line', title: 'Lower', style: lowerStyle, series: formatSeries(lower) }
        ];
    }
};

export default BollingerBands;
