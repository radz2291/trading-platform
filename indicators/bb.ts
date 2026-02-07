import { IndicatorPlugin } from '../types/Indicator';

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
        { id: 'col_basis', label: 'Basis Color', type: 'color', defaultValue: '#FF6D00' },
        { id: 'col_upper', label: 'Upper Color', type: 'color', defaultValue: '#2962FF' },
        { id: 'col_lower', label: 'Lower Color', type: 'color', defaultValue: '#2962FF' }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const period = ctx.inputs['period'] || 20;
        const mult = ctx.inputs['mult'] || 2.0;
        const source = ctx.inputs['source'] || 'close';
        const colBasis = ctx.inputs['col_basis'] || '#FF6D00';
        const colUpper = ctx.inputs['col_upper'] || '#2962FF';
        const colLower = ctx.inputs['col_lower'] || '#2962FF';

        const data = ctx.mainSeries.map(d => d[source]);

        const basis = ctx.utils.sma(data, period);
        const stdDev = ctx.utils.stddev(data, period);

        const upper = basis.map((b, i) => b + (stdDev[i] * mult));
        const lower = basis.map((b, i) => b - (stdDev[i] * mult));

        const timeSeries = ctx.mainSeries.map(d => d.time);

        const formatSeries = (vals: number[]) =>
            timeSeries.map((t, i) => ({ time: t, value: vals[i] })).filter(d => !isNaN(d.value));

        return [
            { type: 'line', title: 'Upper', color: colUpper, series: formatSeries(upper) },
            { type: 'line', title: 'Basis', color: colBasis, series: formatSeries(basis) },
            { type: 'line', title: 'Lower', color: colLower, series: formatSeries(lower) }
        ];
    }
};

export default BollingerBands;
